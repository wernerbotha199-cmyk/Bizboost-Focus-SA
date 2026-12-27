import { HttpError, json, now, uid, cleanSlug, logEvent, setting, bytesOf } from './util.js';
import { requireMember, requireAdmin, authMember } from './auth.js';
import { cleanContent, requirePublishable, sniffImage, MAX_IMAGE } from './validate.js';
import { renderSite, SITE_CSP, UNAVAILABLE_HTML } from './render.js';
import { notifyEnquiry } from './mail.js';
import { serveBundle, ASSET } from './bundle.js';
import { generateCopy, generateImage } from './ai.js';
import { getAccess, canUseBuilder, activate, suspend, resume, recordCancellation, deactivateNow, reinstate, runLifecycle } from './lifecycle.js';
import { BUILDER_HTML } from './builder-page.js';

const BASE = (env) => env.BASE_DOMAIN || 'bizboost-sa.online';
const html = (status, body, extra = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', ...extra } });
async function readJson(req, max = 120_000) {
  const t = await req.text(); if (t.length > max) throw new HttpError(413, 'That is too large.');
  try { return t ? JSON.parse(t) : {}; } catch { throw new HttpError(400, 'Bad request.'); }
}
async function mySite(env, memberId) { return env.DB.prepare('SELECT * FROM bbs_sites WHERE member_id=?').bind(memberId).first(); }
async function needBuilder(env, member) {
  const a = await getAccess(env, member.id);
  if (!canUseBuilder(a)) throw new HttpError(403, a && a.membership_state === 'deactivated' ? 'Your website access has ended. Please contact BizBoost.' : 'Website builder access has not been activated for your account yet. Please contact BizBoost.');
  return a;
}
const view = (s) => s && ({ id: s.id, slug: s.slug, status: s.status, version: s.version, updated: s.updated, published_at: s.published_at, draft: JSON.parse(s.draft_json || '{}'), url: null });

// ---------- tenant sites: <slug>.bizboost-sa.online ----------
async function tenant(env, req, url, slug, ctx) {
  const s = await env.DB.prepare('SELECT id,member_id,slug,status,published_html,published_json FROM bbs_sites WHERE slug=?').bind(slug).first();
  const live = s && s.status === 'published' && s.published_html;
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\n' + (live ? 'Allow: /\n' : 'Disallow: /\n'), { headers: { 'content-type': 'text/plain' } });
  if (url.pathname.startsWith('/_bb/img/') && req.method === 'GET') {
    const id = url.pathname.slice(9);
    if (!live || !/^[a-f0-9]{24}$/.test(id)) return new Response('Not found', { status: 404 });
    const a = await env.DB.prepare('SELECT mime,bytes FROM bbs_assets WHERE id=? AND site_id=?').bind(id, s.id).first();
    if (!a) return new Response('Not found', { status: 404 });
    return new Response(bytesOf(a.bytes), { headers: { 'content-type': a.mime, 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=3600', 'content-security-policy': "default-src 'none'" } });
  }
  if (url.pathname === '/_bb/enquiry' && req.method === 'POST') {
    if (!live) return new Response('Not found', { status: 404 });
    const f = await req.formData().catch(() => null); if (!f) return html(400, 'Bad request');
    if (f.get('website')) return html(200, 'Thank you.');                       // honeypot
    const recent = await env.DB.prepare("SELECT count(*) n FROM bbs_enquiries WHERE site_id=? AND at > ?").bind(s.id, new Date(Date.now() - 36e5).toISOString()).first();
    if (recent.n >= 20) return html(429, 'Too many messages right now. Please try again later.');
    if (f.get('consent') !== '1') return html(400, 'Please tick the consent box.');
    const clip = (k, n) => String(f.get(k) || '').slice(0, n);
    if (!clip('name', 80) || !clip('contact', 120) || !clip('message', 1000)) return html(400, 'Please fill in all fields.');
    await env.DB.prepare('INSERT INTO bbs_enquiries (site_id,at,name,contact,message,consent) VALUES (?,?,?,?,?,1)').bind(s.id, now(), clip('name', 80), clip('contact', 120), clip('message', 1000)).run();
    if (env.RESEND_API_KEY) { const job = notifyEnquiry(env, s, { name: clip('name', 80), contact: clip('contact', 120), message: clip('message', 1000) }); if (ctx && ctx.waitUntil) ctx.waitUntil(job); else await job; }
    return html(200, '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui;text-align:center;padding:15vh 20px"><h1>Thank you</h1><p>Your message was sent. The business will contact you.</p><p><a href="/">Back</a></p>', { 'content-security-policy': SITE_CSP });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  if (!live) return html(404, UNAVAILABLE_HTML, { 'cache-control': 'no-store', 'content-security-policy': SITE_CSP });
  return html(200, s.published_html, { 'cache-control': 'public, max-age=300', 'content-security-policy': SITE_CSP });
}

// ---------- member API ----------
async function api(env, req, url) {
  const p = url.pathname, m = req.method;
  if (p === '/api/sites/me' && m === 'GET') {
    const mem = await requireMember(env, req); const a = await getAccess(env, mem.id); const s = await mySite(env, mem.id);
    const site = view(s); if (site) site.url = 'https://' + s.slug + '.' + BASE(env);
    const day = now().slice(0, 10); const u = await env.DB.prepare('SELECT n FROM bbs_ai_usage WHERE member_id=? AND day=?').bind(mem.id, day).first();
    return json(200, { member: { id: mem.id, name: mem.name, isAdmin: mem.isAdmin }, access: a ? { status: a.status, state: a.membership_state, canBuild: canUseBuilder(a), deactivate_at: a.deactivate_at, commitment_end: a.commitment_end } : null, site, ai: { used: u ? u.n : 0, limit: +(await setting(env, 'ai_daily_limit', '10')) }, base: BASE(env) });
  }
  if (p === '/api/sites/slug-check' && m === 'GET') {
    await requireMember(env, req);
    let slug; try { slug = cleanSlug(url.searchParams.get('slug')); } catch (e) { return json(200, { ok: false, message: e.message }); }
    const t = await env.DB.prepare('SELECT 1 x FROM bbs_sites WHERE slug=?').bind(slug).first();
    return json(200, { ok: !t, slug, message: t ? 'That web address is taken.' : 'Available' });
  }
  if (p === '/api/sites/claim' && m === 'POST') {
    const mem = await requireMember(env, req); await needBuilder(env, mem);
    if (await mySite(env, mem.id)) throw new HttpError(409, 'You already have a website.');
    const b = await readJson(req); const slug = cleanSlug(b.slug); const t = now();
    try { await env.DB.prepare("INSERT INTO bbs_sites (id,member_id,slug,status,draft_json,created,updated) VALUES (?,?,?,'draft','{}',?,?)").bind(uid(12), mem.id, slug, t, t).run(); }
    catch { throw new HttpError(409, 'That web address is taken.'); }
    await logEvent(env, mem.id, mem.id, 'site.claim', slug);
    return json(201, { slug });
  }
  if (p === '/api/sites/draft' && m === 'PUT') {
    const mem = await requireMember(env, req); await needBuilder(env, mem);
    const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'Choose your web address first.');
    const c = cleanContent((await readJson(req)).content);
    await assertAssetsOwned(env, mem.id, c);
    await env.DB.prepare('UPDATE bbs_sites SET draft_json=?, updated=? WHERE id=? AND member_id=?').bind(JSON.stringify(c), now(), s.id, mem.id).run();
    return json(200, { ok: true, content: c });
  }
  if (p === '/api/sites/generate' && m === 'POST') {
    const mem = await requireMember(env, req); await needBuilder(env, mem);
    const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'Choose your web address first.');
    const b = await readJson(req); const c = cleanContent(b.content || JSON.parse(s.draft_json || '{}'));
    if (!c.business.name) throw new HttpError(400, 'Enter your business name first.');
    const day = now().slice(0, 10); const limit = +(await setting(env, 'ai_daily_limit', '10'));
    const u = await env.DB.prepare('INSERT INTO bbs_ai_usage (member_id,day,n) VALUES (?,?,1) ON CONFLICT(member_id,day) DO UPDATE SET n=n+1 RETURNING n').bind(mem.id, day).first();
    if (u.n > limit) throw new HttpError(429, 'You have used today\'s AI allowance. Please try again tomorrow, or edit your text by hand.');
    const out = await generateCopy(env, c, b.instruction);
    await env.DB.prepare('UPDATE bbs_sites SET draft_json=?, updated=? WHERE id=? AND member_id=?').bind(JSON.stringify(out), now(), s.id, mem.id).run();
    return json(200, { content: out });
  }
  if (p === '/api/sites/preview' && m === 'GET') {
    const mem = await requireMember(env, req); const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'Nothing to preview yet.');
    const c = cleanContent(JSON.parse(s.draft_json || '{}'));
    const ids = [c.brand.logo, c.brand.hero, ...c.brand.gallery].filter(Boolean); const map = {};
    for (const id of ids) { const a = await env.DB.prepare('SELECT mime,bytes FROM bbs_assets WHERE id=? AND member_id=?').bind(id, mem.id).first(); if (a) map[id] = 'data:' + a.mime + ';base64,' + toB64(bytesOf(a.bytes)); }
    return json(200, { html: renderSite(c, { preview: true, imgSrc: (id) => map[id] || '' }) });
  }
  if (p === '/api/sites/publish' && m === 'POST') {
    const mem = await requireMember(env, req); const a = await needBuilder(env, mem);
    const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'Nothing to publish yet.');
    const c = cleanContent(JSON.parse(s.draft_json || '{}')); requirePublishable(c); await assertAssetsOwned(env, mem.id, c);
    const v = s.version + 1, t = now();
    await env.DB.prepare("UPDATE bbs_sites SET published_json=?, published_html=?, status='published', version=?, published_at=?, updated=? WHERE id=? AND member_id=?").bind(JSON.stringify(c), renderSite(c), v, t, t, s.id, mem.id).run();
    await env.DB.prepare('INSERT INTO bbs_versions (site_id,version,content_json,created) VALUES (?,?,?,?)').bind(s.id, v, JSON.stringify(c), t).run();
    await logEvent(env, mem.id, mem.id, 'site.publish', 'v' + v);
    void a; return json(200, { ok: true, version: v, url: 'https://' + s.slug + '.' + BASE(env) });
  }
  if (p === '/api/sites/unpublish' && m === 'POST') {
    const mem = await requireMember(env, req); const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'No website.');
    if (s.status === 'published') { await env.DB.prepare("UPDATE bbs_sites SET status='draft', updated=? WHERE id=? AND member_id=?").bind(now(), s.id, mem.id).run(); await logEvent(env, mem.id, mem.id, 'site.unpublish'); }
    return json(200, { ok: true });
  }
  if (p === '/api/sites/assets' && m === 'POST') {
    const mem = await requireMember(env, req); await needBuilder(env, mem);
    const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'Choose your web address first.');
    const buf = await req.arrayBuffer(); if (buf.byteLength > MAX_IMAGE) throw new HttpError(413, 'Images must be under 1.5 MB.');
    const mime = sniffImage(buf); if (!mime) throw new HttpError(415, 'Only PNG, JPG or WebP images are allowed.');
    const n = await env.DB.prepare('SELECT count(*) n FROM bbs_assets WHERE member_id=?').bind(mem.id).first(); if (n.n >= 12) throw new HttpError(409, 'You have reached the image limit (12). Remove one first.');
    const id = uid(12);
    await env.DB.prepare('INSERT INTO bbs_assets (id,member_id,site_id,mime,bytes,size,created) VALUES (?,?,?,?,?,?,?)').bind(id, mem.id, s.id, mime, new Uint8Array(buf), buf.byteLength, now()).run();
    return json(201, { id });
  }
  if (p === '/api/sites/generate-image' && m === 'POST') {
    const mem = await requireMember(env, req); await needBuilder(env, mem);
    const s = await mySite(env, mem.id); if (!s) throw new HttpError(404, 'Choose your web address first.');
    const b = await readJson(req); const kind = ['logo', 'hero', 'gallery'].includes(b.kind) ? b.kind : 'gallery';
    const c = cleanContent(JSON.parse(s.draft_json || '{}'));
    const n = await env.DB.prepare('SELECT count(*) n FROM bbs_assets WHERE member_id=?').bind(mem.id).first(); if (n.n >= 12) throw new HttpError(409, 'You have reached the image limit (12). Remove one first.');
    const day = now().slice(0, 10); const limit = +(await setting(env, 'ai_image_daily_limit', '5'));
    const u = await env.DB.prepare('INSERT INTO bbs_ai_usage (member_id,day,n) VALUES (?,?,1) ON CONFLICT(member_id,day) DO UPDATE SET n=n+1 RETURNING n').bind('img:' + mem.id, day).first();
    if (u.n > limit) throw new HttpError(429, 'You have used today\'s AI picture allowance. Please try again tomorrow or upload your own picture.');
    const bytes = await generateImage(env, c, kind, b.idea);
    const mime = sniffImage(bytes.buffer); if (!mime) throw new HttpError(502, 'The AI did not return a usable picture. Please try again.');
    const id = uid(12);
    await env.DB.prepare('INSERT INTO bbs_assets (id,member_id,site_id,mime,bytes,size,created) VALUES (?,?,?,?,?,?,?)').bind(id, mem.id, s.id, mime, bytes, bytes.byteLength, now()).run();
    await logEvent(env, mem.id, mem.id, 'asset.ai', kind);
    return json(201, { id });
  }
  const asset = /^\/api\/sites\/assets\/([a-f0-9]{24})$/.exec(p);
  if (asset && m === 'DELETE') { const mem = await requireMember(env, req); await env.DB.prepare('DELETE FROM bbs_assets WHERE id=? AND member_id=?').bind(asset[1], mem.id).run(); return json(200, { ok: true }); }
  if (p === '/api/sites/enquiries' && m === 'GET') {
    const mem = await requireMember(env, req); const s = await mySite(env, mem.id); if (!s) return json(200, { items: [] });
    return json(200, { items: (await env.DB.prepare('SELECT at,name,contact,message FROM bbs_enquiries WHERE site_id=? ORDER BY id DESC LIMIT 100').bind(s.id).all()).results });
  }
  if (p === '/api/sites/cancel' && m === 'POST') {
    const mem = await requireMember(env, req); const a = await recordCancellation(env, mem.id, mem.id);
    return json(200, { state: a.membership_state, deactivate_at: a.deactivate_at });
  }
  // ---- admin ----
  if (p === '/api/sites/admin/list' && m === 'GET') {
    await requireAdmin(env, req);
    const rows = (await env.DB.prepare(`SELECT m.id member_id, m.name, m.email, m.company, a.status access_status, a.membership_state, a.commitment_start, a.commitment_end, a.paid_until, a.cancelled_at, a.deactivate_at, a.deactivated_at, s.slug, s.status site_status, s.version, s.created site_created, s.published_at
      FROM members m LEFT JOIN bbs_access a ON a.member_id=m.id LEFT JOIN bbs_sites s ON s.member_id=m.id ORDER BY m.name LIMIT 500`).all()).results;
    const usage = await env.DB.prepare("SELECT (SELECT count(*) FROM bbs_sites) sites,(SELECT count(*) FROM bbs_sites WHERE status='published') published,(SELECT count(*) FROM bbs_ai_usage WHERE day=?) ai_users_today,(SELECT coalesce(sum(n),0) FROM bbs_ai_usage WHERE day=?) ai_calls_today,(SELECT count(*) FROM bbs_enquiries) enquiries").bind(now().slice(0, 10), now().slice(0, 10)).first();
    return json(200, { rows: rows.map((r) => ({ ...r, url: r.slug ? 'https://' + r.slug + '.' + BASE(env) : null })), usage });
  }
  if (p === '/api/sites/admin/action' && m === 'POST') {
    const adm = await requireAdmin(env, req); const b = await readJson(req); const id = String(b.member_id || '');
    if (!(await env.DB.prepare('SELECT 1 x FROM members WHERE id=?').bind(id).first())) throw new HttpError(404, 'Unknown member.');
    const act = b.action;
    if (act === 'activate') await activate(env, id, adm.id, { paidUntil: b.paid_until ? String(b.paid_until).slice(0, 10) : null });
    else if (act === 'suspend') await suspend(env, id, adm.id);
    else if (act === 'resume') await resume(env, id, adm.id);
    else if (act === 'cancel') await recordCancellation(env, id, adm.id);
    else if (act === 'deactivate') await deactivateNow(env, id, adm.id);
    else if (act === 'reinstate') await reinstate(env, id, adm.id);
    else if (act === 'paid_until') { await env.DB.prepare('UPDATE bbs_access SET paid_until=?, updated=? WHERE member_id=?').bind(String(b.paid_until || '').slice(0, 10) || null, now(), id).run(); await logEvent(env, adm.id, id, 'payment.paid_until', b.paid_until); }
    else throw new HttpError(400, 'Unknown action.');
    return json(200, { ok: true });
  }
  if (p === '/api/sites/admin/events' && m === 'GET') { await requireAdmin(env, req); return json(200, { items: (await env.DB.prepare('SELECT * FROM bbs_events ORDER BY id DESC LIMIT 200').all()).results }); }
  if (p === '/api/sites/admin/run-lifecycle' && m === 'POST') { const adm = await requireAdmin(env, req); const r = await runLifecycle(env); await logEvent(env, adm.id, null, 'cron.manual', JSON.stringify(r)); return json(200, r); }
  throw new HttpError(404, 'Not found');
}
async function assertAssetsOwned(env, memberId, c) {
  const ids = [c.brand.logo, c.brand.hero, ...c.brand.gallery].filter(Boolean);
  for (const id of ids) { const a = await env.DB.prepare('SELECT 1 x FROM bbs_assets WHERE id=? AND member_id=?').bind(id, memberId).first(); if (!a) throw new HttpError(400, 'One of the images does not belong to your account.'); }
}
function toB64(bytes) { const u = bytesOf(bytes); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); const host = url.hostname.toLowerCase(); const base = BASE(env);
    try {
      const m = host.endsWith('.' + base) ? host.slice(0, -(base.length + 1)) : null;
      if (m && /^[a-z0-9-]{3,40}$/.test(m) && m !== 'www') return await tenant(env, req, url, m, ctx);
      if (url.pathname === ASSET && req.method === 'GET') return await serveBundle(env, req);
      if (url.pathname.startsWith('/api/sites/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.get('origin') && new URL(req.headers.get('origin')).hostname !== host) throw new HttpError(403, 'Cross-site request blocked.');
        return await api(env, req, url);
      }
      if (url.pathname === '/builder' || url.pathname === '/builder/') return html(200, BUILDER_HTML, { 'cache-control': 'no-store', 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'" });
      return fetch(req);   // anything else (e.g. www) passes straight through to the existing site
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { error: e.message });
      console.log('error', e && e.stack || e); return json(500, { error: 'Something went wrong. Please try again.' });
    }
  },
  async scheduled(_ev, env, ctx) { ctx.waitUntil(runLifecycle(env)); },
};
export { renderSite, runLifecycle };
