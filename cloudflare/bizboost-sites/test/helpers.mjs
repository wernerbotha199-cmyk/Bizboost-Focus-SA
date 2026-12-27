import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { __test } from '../src/auth.js';
const here = dirname(fileURLToPath(import.meta.url));
// Real D1 returns BLOB columns as plain arrays of numbers; mimic that so tests catch byte-handling bugs.
const d1row = (r) => { if (!r) return null; const o = {}; for (const k in r) o[k] = r[k] instanceof Uint8Array ? Array.from(r[k]) : r[k]; return o; };
// Minimal D1 shim over node:sqlite so the real SQL runs in tests.
export function makeDB() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE members (id TEXT PRIMARY KEY, name TEXT, email TEXT, company TEXT, role TEXT, disabled INTEGER DEFAULT 0, tokenKey TEXT);
           CREATE TABLE _collections (id TEXT PRIMARY KEY, name TEXT, type TEXT, options TEXT);`);
  db.exec(readFileSync(join(here, '../migrations/001_sites.sql'), 'utf8'));
  const wrap = (sql, args = []) => ({
    bind: (...a) => wrap(sql, a),
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: r.changes } }; },
    first: async () => d1row(db.prepare(sql).get(...args)),
    all: async () => ({ results: db.prepare(sql).all(...args).map(d1row) }),
  });
  return { raw: db, prepare: (sql) => wrap(sql) };
}
const b64s = (s) => Buffer.from(s).toString('base64url');
export async function addMember(env, id, role = '', extra = {}) {
  env.DB.raw.prepare('INSERT INTO members (id,name,email,company,role,tokenKey) VALUES (?,?,?,?,?,?)').run(id, 'Member ' + id, id + '@example.com', 'Co ' + id, role, 'tk_' + id);
  const head = b64s(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64s(JSON.stringify({ id, collectionId: extra.collectionId || 'pbc_2620428958', type: 'auth', exp: Math.floor(Date.now() / 1e3) + 3600 }));
  const sig = await __test.hmac('tk_' + id + 'colsecret', head + '.' + body);
  return head + '.' + body + '.' + sig;
}
export function makeEnv(aiOut) {
  const DB = makeDB();
  DB.raw.prepare("INSERT INTO _collections VALUES ('pbc_2620428958','members','auth',?)").run(JSON.stringify({ authToken: { secret: 'colsecret', duration: 432000 } }));
  DB.raw.prepare("INSERT INTO _collections VALUES ('pbc_3142635823','_superusers','auth',?)").run(JSON.stringify({ authToken: { secret: 'colsecret' } }));
  return { DB, BASE_DOMAIN: 'bizboost-sa.online', AI: { run: async (model) => model.includes('flux') ? { image: Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0,1,2,3,4]).toString('base64') } : ({ response: JSON.stringify(aiOut || { tagline: 'Fresh bread daily', intro: 'A local bakery.', about: 'We bake.', whyChoose: ['Local'], services: [{ title: 'Bread', description: 'Baked fresh.' }] }) }) } };
}
export const call = (worker, env, host, path, { method = 'GET', token, body, raw, headers = {} } = {}) => {
  const h = { ...headers }; if (token) h.authorization = 'Bearer ' + token;
  let b; if (raw) b = raw; else if (body !== undefined) { b = JSON.stringify(body); h['content-type'] = 'application/json'; }
  return worker.fetch(new Request('https://' + host + path, { method, headers: h, body: b }), env, { waitUntil() { } });
};
