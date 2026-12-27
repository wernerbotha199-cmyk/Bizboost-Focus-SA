export const RESERVED = new Set(['www','admin','api','mail','smtp','imap','pop','ftp','studio','builder','app','dev','test','stage','staging','cdn','assets','static','blog','shop','support','help','login','register','dashboard','ns1','ns2','autodiscover','webmail','status','bizboost','root','postmaster','abuse','security']);
export const now = () => new Date().toISOString();
export const addDays = (iso, d) => new Date(new Date(iso).getTime() + d * 864e5).toISOString();
export const uid = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map((x) => x.toString(16).padStart(2, '0')).join('');
export function cleanSlug(s) {
  const slug = String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  if (slug.length < 3) throw new HttpError(400, 'Choose a web address of at least 3 letters or numbers.');
  if (RESERVED.has(slug)) throw new HttpError(400, 'That web address is reserved. Please choose another.');
  return slug;
}
export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const json = (status, data, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export async function logEvent(env, actor, memberId, action, detail) {
  await env.DB.prepare('INSERT INTO bbs_events (at, actor, member_id, action, detail) VALUES (?,?,?,?,?)').bind(now(), actor || null, memberId || null, action, detail ? String(detail).slice(0, 500) : null).run();
}
export async function setting(env, k, dflt) {
  const r = await env.DB.prepare('SELECT v FROM bbs_settings WHERE k=?').bind(k).first();
  return r ? r.v : dflt;
}

// D1 returns BLOB columns as a plain array of numbers (not bytes), so always normalise before serving or encoding.
export function bytesOf(x) {
  if (x instanceof Uint8Array) return x;
  if (x instanceof ArrayBuffer) return new Uint8Array(x);
  if (Array.isArray(x)) return Uint8Array.from(x);
  if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
  return new Uint8Array(0);
}
