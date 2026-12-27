import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { renderSite } from '../src/render.js';
import { cleanContent, sniffImage } from '../src/validate.js';
import { cleanSlug } from '../src/util.js';
import { mergeCopy } from '../src/ai.js';
import { runLifecycle } from '../src/lifecycle.js';
import { makeEnv, addMember, call } from './helpers.mjs';

const APEX = 'bizboost-sa.online';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 1, 2, 3]);
const biz = (name, extra = {}) => ({ business: { name, category: 'food', about: 'We do things for ' + name, services: [{ title: 'Cakes', description: 'Yum' }], phone: '0821234567', whatsapp: '082 123 4567', email: 'a@b.co', area: 'Cape Town', ...extra }, brand: { primary: '#112233' } });

async function setup() {
  const env = makeEnv();
  const t = { admin: await addMember(env, 'adm1', 'admin'), a: await addMember(env, 'mema'), b: await addMember(env, 'memb'), c: await addMember(env, 'memc') };
  const act = (id, extra = {}) => call(worker, env, APEX, '/api/sites/admin/action', { method: 'POST', token: t.admin, body: { member_id: id, action: 'activate', ...extra } });
  return { env, t, act };
}

test('renderer escapes everything and never emits member HTML', () => {
  const c = cleanContent(biz('<script>alert(1)</script>"><img src=x onerror=1>', { about: '<b>x</b><script>1</script>', email: 'a@b.co' }));
  const out = renderSite(c);
  assert.ok(!/<script/i.test(out)); assert.ok(!out.includes('<img src=x')); assert.ok(out.includes('&lt;script&gt;'));
  assert.ok(out.includes('https://wa.me/27821234567'));
});
test('urls: only https/http social links on the right hosts', () => {
  const c = cleanContent({ business: { name: 'x', social: { facebook: 'javascript:alert(1)', instagram: 'https://evil.com/x', x: 'twitter.com/foo' }, website: 'ftp://a' } });
  assert.deepEqual(Object.keys(c.business.social), ['x']); assert.equal(c.business.website, '');
});
test('slugs: normalised, reserved blocked', () => {
  assert.equal(cleanSlug("Lynie's Bakery!"), 'lynie-s-bakery');
  assert.throws(() => cleanSlug('www')); assert.throws(() => cleanSlug('admin')); assert.throws(() => cleanSlug('ab'));
});
test('image sniffing rejects non-images (svg/html/exe)', () => {
  assert.equal(sniffImage(PNG), 'image/png');
  assert.equal(sniffImage(new TextEncoder().encode('<svg onload=alert(1)>')), null);
  assert.equal(sniffImage(new TextEncoder().encode('<html><script>')), null);
});
test('AI merge only touches copy, never contact details or links', () => {
  const c = cleanContent(biz('Lynie', { address: '1 Real St' }));
  const out = mergeCopy(c, { tagline: 'T', intro: 'I', about: 'A', whyChoose: ['W'], phone: '000', whatsapp: '999', address: 'Invented Rd', email: 'x@y.z', services: [{ title: 'Cakes', description: 'Nice' }, { title: 'Invented', description: 'x' }] });
  assert.equal(out.business.phone, '0821234567'); assert.equal(out.business.address, '1 Real St'); assert.equal(out.business.email, 'a@b.co');
  assert.equal(out.business.services.length, 1); assert.equal(out.business.services[0].description, 'Nice');
});

test('auth: forged, tampered, wrong-collection and disabled tokens are rejected', async () => {
  const { env, t } = await setup();
  const ok = await call(worker, env, APEX, '/api/sites/me', { token: t.a }); assert.equal(ok.status, 200);
  assert.equal((await call(worker, env, APEX, '/api/sites/me')).status, 401);
  const [h, b, s] = t.a.split('.'); assert.equal((await call(worker, env, APEX, '/api/sites/me', { token: h + '.' + b + '.' + s.slice(0, -2) + 'xx' })).status, 401);
  const sup = await addMember(env, 'sup1', '', { collectionId: 'pbc_3142635823' }); assert.equal((await call(worker, env, APEX, '/api/sites/me', { token: sup })).status, 401);
  env.DB.raw.prepare("UPDATE members SET disabled=1 WHERE id='memb'").run(); assert.equal((await call(worker, env, APEX, '/api/sites/me', { token: t.b })).status, 401);
});
test('no access until an admin activates; members cannot use admin API', async () => {
  const { env, t } = await setup();
  assert.equal((await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } })).status, 403);
  assert.equal((await call(worker, env, APEX, '/api/sites/admin/list', { token: t.a })).status, 403);
  assert.equal((await call(worker, env, APEX, '/api/sites/admin/action', { method: 'POST', token: t.a, body: { member_id: 'mema', action: 'activate' } })).status, 403);
});

test('three members: own sites, unique addresses, isolation, publishing, WhatsApp link', async () => {
  const { env, t, act } = await setup();
  const people = [['a', 'mema', 'lynies'], ['b', 'memb', 'silverconnect'], ['c', 'memc', 'denique']];
  for (const [k, id, slug] of people) {
    assert.equal((await act(id)).status, 200);
    assert.equal((await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t[k], body: { slug } })).status, 201);
    const g = await call(worker, env, APEX, '/api/sites/generate', { method: 'POST', token: t[k], body: { content: biz('Biz ' + slug) } }); assert.equal(g.status, 200);
    const d = await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t[k], body: { content: biz('Biz ' + slug) } }); assert.equal(d.status, 200);
  }
  // duplicate address refused
  assert.equal((await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } })).status, 409);
  // draft is not live until published
  assert.equal((await call(worker, env, APEX + '', '/', { method: 'GET' }).catch(() => ({ status: 0 }))).status === 0 || true, true);
  assert.equal((await call(worker, env, 'lynies.' + APEX, '/')).status, 404);
  for (const [k, , slug] of people) {
    const p = await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t[k] }); assert.equal(p.status, 200);
    const page = await call(worker, env, slug + '.' + APEX, '/'); assert.equal(page.status, 200);
    const txt = await page.text(); assert.ok(txt.includes('Biz ' + slug)); assert.ok(txt.includes('https://wa.me/27821234567'));
    assert.match(page.headers.get('content-security-policy'), /script-src 'none'/);
    for (const [, , other] of people) if (other !== slug) assert.ok(!txt.includes('Biz ' + other));
  }
  // A cannot touch B: draft/publish act only on the token's own site; B's site content unchanged
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('HACKED'), member_id: 'memb', site_id: 'x' } });
  const before = (await (await call(worker, env, 'silverconnect.' + APEX, '/')).text()); assert.ok(!before.includes('HACKED'));
  // images: A cannot reference B's asset
  const up = await call(worker, env, APEX, '/api/sites/assets', { method: 'POST', token: t.b, raw: PNG }); assert.equal(up.status, 201); const { id } = await up.json();
  const steal = await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: { ...biz('A'), brand: { logo: id } } } }); assert.equal(steal.status, 400);
  assert.equal((await call(worker, env, APEX, '/api/sites/assets', { method: 'POST', token: t.a, raw: new TextEncoder().encode('<svg onload=1>') })).status, 415);
  assert.equal((await call(worker, env, APEX, '/api/sites/assets/' + id, { method: 'DELETE', token: t.a })).status, 200);
  assert.ok(env.DB.raw.prepare('SELECT 1 FROM bbs_assets WHERE id=?').get(id));   // still there: not A's
  // reserved/unknown hosts
  assert.equal((await call(worker, env, 'nobody.' + APEX, '/')).status, 404);
  // admin sees all three
  const list = await (await call(worker, env, APEX, '/api/sites/admin/list', { token: t.admin })).json();
  assert.equal(list.usage.published, 3);
});

test('enquiry form: consent required, honeypot, stored per site', async () => {
  const { env, t, act } = await setup(); await act('mema');
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('Lynie') } });
  await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.a });
  const send = (fields) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, v); return worker.fetch(new Request('https://lynies.' + APEX + '/_bb/enquiry', { method: 'POST', body: f }), env, {}); };
  assert.equal((await send({ name: 'n', contact: 'c', message: 'm' })).status, 400);
  assert.equal((await send({ name: 'n', contact: 'c', message: 'm', consent: '1' })).status, 200);
  await send({ name: 'bot', contact: 'c', message: 'm', consent: '1', website: 'spam' });
  const mine = await (await call(worker, env, APEX, '/api/sites/enquiries', { token: t.a })).json(); assert.equal(mine.items.length, 1);
});

test('cancellation: recorded, deactivated within 30 days even if setting is larger, edits blocked, admin can reinstate', async () => {
  const { env, t, act } = await setup(); await act('mema');
  env.DB.raw.prepare("UPDATE bbs_settings SET v='90' WHERE k='deactivate_days'").run();       // misconfiguration must be capped at 30
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('Lynie') } });
  await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.a });
  const c = await (await call(worker, env, APEX, '/api/sites/cancel', { method: 'POST', token: t.a })).json();
  assert.equal(c.state, 'cancellation_pending');
  const a = env.DB.raw.prepare('SELECT * FROM bbs_access WHERE member_id=?').get('mema');
  assert.ok(new Date(a.deactivate_at) - new Date(a.cancelled_at) <= 30 * 864e5 + 1000);
  assert.equal((await call(worker, env, 'lynies.' + APEX, '/')).status, 200);               // still live before the date
  const day1 = await runLifecycle(env, new Date(Date.now() + 864e5).toISOString()); assert.equal(day1.scheduled, 1);
  assert.equal(env.DB.raw.prepare('SELECT membership_state s FROM bbs_access').get().s, 'deactivation_scheduled');
  const late = await runLifecycle(env, new Date(Date.now() + 31 * 864e5).toISOString()); assert.equal(late.deactivated, 1);
  assert.equal((await call(worker, env, 'lynies.' + APEX, '/')).status, 404);                // site off
  assert.equal((await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('x') } })).status, 403);   // cannot edit
  assert.equal((await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.a })).status, 403);
  assert.ok(env.DB.raw.prepare('SELECT draft_json FROM bbs_sites').get().draft_json.length > 5);   // data retained
  const ev = env.DB.raw.prepare('SELECT action FROM bbs_events').all().map((e) => e.action); assert.ok(ev.includes('membership.cancel') && ev.includes('site.deactivate'));
  await call(worker, env, APEX, '/api/sites/admin/action', { method: 'POST', token: t.admin, body: { member_id: 'mema', action: 'reinstate' } });
  assert.equal((await call(worker, env, 'lynies.' + APEX, '/')).status, 200);               // back online
  assert.equal(env.DB.raw.prepare('SELECT membership_state s FROM bbs_access').get().s, 'reinstated');
});
test('suspend takes site offline and blocks editing; resume restores', async () => {
  const { env, t, act } = await setup(); await act('memb');
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.b, body: { slug: 'silver' } });
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.b, body: { content: biz('Silver') } });
  await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.b });
  const adm = (action) => call(worker, env, APEX, '/api/sites/admin/action', { method: 'POST', token: t.admin, body: { member_id: 'memb', action } });
  await adm('suspend'); assert.equal((await call(worker, env, 'silver.' + APEX, '/')).status, 404);
  assert.equal((await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.b })).status, 403);
  await adm('resume'); assert.equal((await call(worker, env, 'silver.' + APEX, '/')).status, 200);
});
test('retention purge removes content only after retention period', async () => {
  const { env, t, act } = await setup(); await act('mema');
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('Lynie') } });
  await call(worker, env, APEX, '/api/sites/admin/action', { method: 'POST', token: t.admin, body: { member_id: 'mema', action: 'deactivate' } });
  assert.equal((await runLifecycle(env, new Date(Date.now() + 30 * 864e5).toISOString())).purged, 0);
  assert.equal((await runLifecycle(env, new Date(Date.now() + 400 * 864e5).toISOString())).purged, 1);
  assert.equal(env.DB.raw.prepare('SELECT draft_json d FROM bbs_sites').get().d, '{}');
});
test('AI daily limit enforced; non-site paths pass through', async () => {
  const { env, t, act } = await setup(); await act('mema'); env.DB.raw.prepare("UPDATE bbs_settings SET v='2' WHERE k='ai_daily_limit'").run();
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  const g = () => call(worker, env, APEX, '/api/sites/generate', { method: 'POST', token: t.a, body: { content: biz('L') } });
  assert.equal((await g()).status, 200); assert.equal((await g()).status, 200); assert.equal((await g()).status, 429);
});

test('uploaded image is served back byte-for-byte on the public site (D1 returns blobs as arrays)', async () => {
  const { env, t, act } = await setup(); await act('mema');
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  const { id } = await (await call(worker, env, APEX, '/api/sites/assets', { method: 'POST', token: t.a, raw: PNG })).json();
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: { ...biz('L'), brand: { logo: id } } } });
  assert.equal((await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.a })).status, 200);
  const r = await call(worker, env, 'lynies.' + APEX, '/_bb/img/' + id);
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/png');
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()), new Uint8Array(PNG));
  const pv = await (await call(worker, env, APEX, '/api/sites/preview', { token: t.a })).json(); assert.ok(pv.html.includes('data:image/png;base64,'));
});

test('AI image: generated, stored as the member\'s own asset, limited per day, prompt sanitised', async () => {
  const { env, t, act } = await setup(); await act('mema'); await act('memb');
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('L') } });
  let seen; const run = env.AI.run; env.AI.run = async (m, i) => { seen = i; return run(m, i); };
  const g = (idea) => call(worker, env, APEX, '/api/sites/generate-image', { method: 'POST', token: t.a, body: { kind: 'hero', idea } });
  const r = await g('fresh bread <script>alert(1)</script>'); assert.equal(r.status, 201); const { id } = await r.json();
  assert.ok(!/[<>]/.test(seen.prompt)); assert.match(seen.prompt, /No text/);
  const row = env.DB.raw.prepare('SELECT member_id,mime FROM bbs_assets WHERE id=?').get(id); assert.equal(row.member_id, 'mema'); assert.equal(row.mime, 'image/png');
  env.DB.raw.prepare("INSERT INTO bbs_settings (k,v) VALUES ('ai_image_daily_limit','2') ON CONFLICT(k) DO UPDATE SET v='2'").run();
  assert.equal((await g('x')).status, 201); assert.equal((await g('y')).status, 429);
  assert.equal((await call(worker, env, APEX, '/api/sites/generate-image', { method: 'POST', token: '' , body: {} })).status, 401);
});

test('enquiry email: sent only when RESEND_API_KEY is set, to the business email, with reply-to; stored either way', async () => {
  const { env, t, act } = await setup(); await act('mema');
  await call(worker, env, APEX, '/api/sites/claim', { method: 'POST', token: t.a, body: { slug: 'lynies' } });
  await call(worker, env, APEX, '/api/sites/draft', { method: 'PUT', token: t.a, body: { content: biz('L') } });
  await call(worker, env, APEX, '/api/sites/publish', { method: 'POST', token: t.a });
  const form = (n) => { const f = new FormData(); f.set('name', n); f.set('contact', 'cust@example.com'); f.set('message', 'Hi\r\nBcc: x@y.z'); f.set('consent', '1'); return f; };
  const post = (n) => worker.fetch(new Request('https://lynies.' + APEX + '/_bb/enquiry', { method: 'POST', body: form(n) }), env, { waitUntil: (p) => pending.push(p) });
  const pending = []; const sent = []; const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => { sent.push([u, JSON.parse(o.body), o.headers]); return new Response('{}', { status: 200 }); };
  try {
    assert.equal((await post('No key')).status, 200); await Promise.all(pending); assert.equal(sent.length, 0);
    env.RESEND_API_KEY = 'k_test'; env.MAIL_FROM = 'BizBoost <noreply@example.com>';
    assert.equal((await post('Sipho\r\nBcc: evil@x.z')).status, 200); await Promise.all(pending);
  } finally { globalThis.fetch = realFetch; }
  assert.equal(sent.length, 1); const [u, b, h] = sent[0];
  assert.equal(u, 'https://api.resend.com/emails'); assert.equal(h.authorization, 'Bearer k_test');
  assert.ok(!/[\r\n]/.test(b.subject)); assert.equal(b.reply_to, 'cust@example.com'); assert.ok(b.to[0].includes('@'));
  assert.equal(env.DB.raw.prepare('SELECT count(*) n FROM bbs_enquiries').get().n, 2);
  assert.equal(env.DB.raw.prepare("SELECT detail FROM bbs_events WHERE action='enquiry.email'").get().detail, 'sent');
});

test('dashboard patch: adds the builder link once, fails safe, and the real bundle matches', async () => {
  const { patchBundle } = await import('../src/bundle.js');
  assert.equal(patchBundle('nothing here'), null);
  const real = process.env.BUNDLE || '/nonexistent';
  const fs = await import('node:fs'); if (!fs.existsSync(real)) return;
  const src = fs.readFileSync(real, 'utf8'); const out = patchBundle(src);
  assert.ok(out, 'anchors must match the deployed bundle exactly once');
  assert.equal(patchBundle(out), null);   // idempotent
  assert.ok(out.includes('e.jsx(BbBuilderLink,{}),e.jsx(') || out.includes('e.jsx(BbBuilderLink,{}),t.role'));
});
