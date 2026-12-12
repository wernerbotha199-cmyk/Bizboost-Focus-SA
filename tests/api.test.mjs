// Integration tests for CONTINUE.md engineering protocol item 5:
// auth, owner isolation, admin-only routes, filtering, approval, moderation, CSV export, CSRF, audit, throttle.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bizboost-test-'));
Object.assign(process.env, { NODE_ENV: 'test', DATA_DIR: dir, JWT_SECRET: 'test-secret-test-secret-test-secret-1234', ADMIN_EMAIL: 'admin@test.local', ADMIN_PASSWORD: 'Admin-Test-Password-2026', APP_ORIGIN: 'http://localhost:5173' });
delete process.env.ANTHROPIC_API_KEY;

let server, base, db;
before(async () => {
  const { createApp } = await import('../server/app.js');
  ({ db } = await import('../server/db.js'));
  server = createApp().listen(0); base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server?.close(); db?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

// Minimal browser-like client: keeps cookies and sends the CSRF header like client/src/api.js does.
function client() {
  const jar = new Map();
  const store = res => { for (const c of res.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i), v = kv.slice(i + 1); c.toLowerCase().includes('expires=thu, 01 jan 1970') ? jar.delete(k) : jar.set(k, v); } };
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  async function call(method, p, body, { csrf = true } = {}) {
    if (!jar.has('bb_csrf')) store(await fetch(base + '/api/health'));
    const headers = { 'content-type': 'application/json', cookie: cookie() };
    if (csrf && method !== 'GET') headers['x-csrf-token'] = jar.get('bb_csrf');
    const res = await fetch(base + '/api' + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
    store(res);
    const type = res.headers.get('content-type') || '';
    return { status: res.status, headers: res.headers, body: type.includes('json') ? await res.json() : await res.text() };
  }
  return { get: p => call('GET', p), post: (p, b, o) => call('POST', p, b, o), patch: (p, b) => call('PATCH', p, b), del: p => call('DELETE', p) };
}
const login = async (c, email, password) => c.post('/auth/login', { email, password });
const ADMIN = ['admin@test.local', 'Admin-Test-Password-2026'];
const register = async (name) => { const c = client(); const email = `${name.toLowerCase().replace(/ /g,'')}-${Math.random().toString(36).slice(2)}@example.com`; const r = await c.post('/auth/register', { name, email, password: 'a-long-password-123' }); assert.equal(r.status, 201); return { c, email }; };
const bizBody = { name: 'Test Plumbing Co', category: 'trades-industrial-technical', province: 'western-cape', city: 'Langebaan', description: 'Pipes.' };

test('health and readiness', async () => {
  const c = client();
  assert.equal((await c.get('/health')).body.ok, true);
  const r = await fetch(base + '/api/ready'); assert.equal(r.status, 200); assert.equal((await r.json()).db, 'up');
  assert.ok((await fetch(base + '/api/health')).headers.get('x-request-id'));
});

test('CSRF: state-changing request without token is refused, with token is accepted', async () => {
  const c = client();
  const body = { name: 'Csrf Tester', email: 'csrf@example.com', message: 'A valid message body.' };
  assert.equal((await c.post('/contact', body, { csrf: false })).status, 403);
  assert.equal((await c.post('/contact', body)).status, 201);
});

test('auth: register, session, logout, wrong password', async () => {
  const { c, email } = await register('Ada');
  assert.equal((await c.get('/auth/me')).body.user.email, email);
  assert.equal((await c.post('/auth/logout')).status, 200);
  assert.equal((await c.get('/auth/me')).body.user, null);
  assert.equal((await login(c, email, 'wrong-password')).status, 401);
  assert.equal((await login(c, email, 'a-long-password-123')).status, 200);
  assert.equal((await c.post('/auth/register', { name: 'Dup', email, password: 'a-long-password-123' })).status, 409);
});

test('admin-only routes: anonymous 401, owner 403, admin 200', async () => {
  const anon = client(); assert.equal((await anon.get('/admin/overview')).status, 401);
  const { c } = await register('Owner'); for (const p of ['/admin/overview', '/admin/partners.csv', '/admin/marketing', '/admin/ai/agents']) assert.equal((await c.get(p)).status, 403, p);
  assert.equal((await c.patch('/admin/businesses/1', { status: 'published' })).status, 403);
  const a = client(); assert.equal((await login(a, ...ADMIN)).status, 200);
  assert.equal((await a.get('/admin/overview')).status, 200);
});

test('business approval workflow and owner isolation', async () => {
  const { c: owner } = await register('Owner A'); const { c: other } = await register('Owner B');
  const created = await owner.post('/businesses', bizBody); assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.id;
  const publicList = async () => (await client().get('/businesses?q=Test%20Plumbing')).body.businesses;
  assert.equal((await publicList()).length, 0, 'pending listing is not public');
  assert.equal((await other.patch(`/businesses/${id}`, { description: 'hijack' })).status, 403);
  assert.equal((await other.del(`/businesses/${id}`)).status, 403);
  const admin = client(); await login(admin, ...ADMIN);
  assert.equal((await admin.patch(`/admin/businesses/${id}`, { status: 'published' })).status, 200);
  assert.equal((await publicList()).length, 1, 'published listing is public');
  assert.equal((await owner.patch(`/businesses/${id}`, { description: 'Updated' })).status, 200);
  assert.equal((await publicList()).length, 0, 'edits send the listing back to pending');
  assert.equal((await owner.del(`/businesses/${id}`)).status, 200);
});

test('directory filtering', async () => {
  const c = client();
  const all = (await c.get('/communities')).body; assert.ok(all.total >= 20);
  const gp = (await c.get('/communities?province=gauteng')).body; assert.ok(gp.total > 0 && gp.communities.every(x => x.province === 'gauteng'));
  const q = (await c.get('/communities?q=Cape%20Town')).body; assert.ok(q.communities.every(x => /cape town/i.test(x.name + x.city + x.description)));
  assert.ok((await c.get('/businesses?province=western-cape')).body.businesses.every(b => b.province === 'western-cape'));
});

test('review moderation: pending until published, resubmission returns to moderation', async () => {
  const { c: user } = await register('Reviewer'); const admin = client(); await login(admin, ...ADMIN);
  const cid = (await client().get('/communities')).body.communities[0].id;
  assert.equal((await user.post(`/communities/${cid}/reviews`, { rating: 0, body: 'bad' })).status, 400);
  assert.equal((await user.post(`/communities/${cid}/reviews`, { rating: 5, body: 'Really helpful community.' })).status, 201);
  const reviewsOf = async () => (await client().get(`/communities/${cid}`)).body.community.reviews;
  assert.equal((await reviewsOf()).length, 0);
  const rid = (await admin.get('/admin/overview')).body.reviews[0].id;
  assert.equal((await admin.patch(`/admin/reviews/${rid}`, { status: 'published' })).status, 200);
  assert.equal((await reviewsOf()).length, 1);
  await user.post(`/communities/${cid}/reviews`, { rating: 4, body: 'Edited my review text.' });
  assert.equal((await reviewsOf()).length, 0, 'edited review is hidden until re-approved');
  assert.equal((await client().post('/communities/1/reviews', { rating: 5, body: 'Anonymous should fail.' })).status, 401);
});

test('Growth Partner applications, admin status and CSV export', async () => {
  const c = client();
  const bad = await c.post('/partners', { name: 'X' }); assert.equal(bad.status, 400);
  const ok = await c.post('/partners', { name: 'Pat Partner', email: 'pat@example.com', phone: '0821234567', province: 'western-cape', city: 'Langebaan', motivation: 'I want to help local businesses grow.' });
  assert.equal(ok.status, 201);
  const admin = client(); await login(admin, ...ADMIN);
  const pid = (await admin.get('/admin/overview')).body.partners[0].id;
  assert.equal((await admin.patch(`/admin/partners/${pid}`, { status: 'approved' })).status, 200);
  assert.equal((await admin.patch(`/admin/partners/${pid}`, { status: 'bogus' })).status, 400);
  const csv = await admin.get('/admin/partners.csv'); assert.match(csv.headers.get('content-type'), /text\/csv/); assert.match(csv.body, /Pat Partner/);
  assert.equal((await c.get('/admin/partners.csv')).status, 401);
});

test('marketing engine: admin CRUD works, AI reports it is not configured', async () => {
  const a = client(); await login(a, ...ADMIN);
  const camp = await a.post('/admin/campaigns', { name: 'Test campaign', goal: 'Grow', channels: ['WhatsApp'], budget_zar: 1000 }); assert.equal(camp.status, 201);
  const item = await a.post('/admin/content', { campaign_id: camp.body.id, publish_date: '2026-12-20', channel: 'Facebook', title: 'Post' }); assert.equal(item.status, 201);
  assert.equal((await a.get('/admin/marketing')).body.content.length, 1);
  assert.equal((await a.del(`/admin/campaigns/${camp.body.id}`)).status, 200);
  assert.equal((await a.get('/admin/marketing')).body.content.length, 0, 'content cascades with its campaign');
  assert.equal((await a.get('/admin/ai/agents')).body.configured, false);
  const ai = await a.post('/admin/ai/autopilot', { brief: 'Grow partner applications in KZN with R6000 over four weeks.' });
  assert.equal(ai.status, 502); assert.match(ai.body.error, /ANTHROPIC_API_KEY/);
});

test('audit trail records admin actions and sign-in outcomes without bodies', async () => {
  const rows = db.prepare('SELECT event,path,status,actor FROM audit_log').all();
  assert.ok(rows.some(r => r.event === 'admin_action' && r.path.startsWith('/api/admin/businesses/') && r.status === 200));
  assert.ok(rows.some(r => r.event === 'login_failed'));
  assert.ok(rows.some(r => r.event === 'login'));
  assert.equal(rows.some(r => JSON.stringify(r).includes('Admin-Test-Password')), false);
});

test('sign-in throttle: 5 failures lock the account, correct password stays blocked during lock', async () => {
  const { resetLoginThrottle } = await import('../server/loginThrottle.js'); resetLoginThrottle();
  const { email, c } = await register('Locky'); const fresh = client();
  for (let i = 0; i < 5; i++) assert.equal((await login(fresh, email, 'nope-nope-nope')).status, 401);
  const locked = await login(fresh, email, 'a-long-password-123'); assert.equal(locked.status, 429);
  resetLoginThrottle(); assert.equal((await login(fresh, email, 'a-long-password-123')).status, 200);
});
