// Verifies the SAME session token the live bizboost-cloud Worker issues (PocketBase-style HS256 JWT),
// read-only: members.tokenKey + collection authToken secret. Never writes to members.
import { HttpError } from './util.js';
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64uStr = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
function safeEq(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export async function authMember(env, req) {
  const h = req.headers.get('authorization') || '';
  const parts = h.replace(/^Bearer\s+/i, '').split('.');
  if (parts.length !== 3) return null;
  let claims; try { claims = JSON.parse(unb64uStr(parts[1])); } catch { return null; }
  if (claims.type !== 'auth' || !claims.id || !claims.collectionId || (claims.exp && claims.exp < Date.now() / 1e3)) return null;
  const col = await env.DB.prepare('SELECT id,name,type,options FROM _collections WHERE id=?').bind(claims.collectionId).first();
  if (!col || col.type !== 'auth' || col.name !== 'members') return null;   // only member accounts may use the builder
  let secret = ''; try { secret = (JSON.parse(col.options || '{}').authToken || {}).secret || ''; } catch { }
  const rec = await env.DB.prepare('SELECT id,email,name,role,disabled,tokenKey FROM members WHERE id=?').bind(claims.id).first();
  if (!rec || rec.disabled) return null;
  const sig = await hmac(rec.tokenKey + secret, parts[0] + '.' + parts[1]);
  if (!safeEq(sig, parts[2])) return null;
  return { id: rec.id, email: rec.email, name: rec.name, isAdmin: rec.role === 'admin' };
}
export async function requireMember(env, req) {
  const m = await authMember(env, req);
  if (!m) throw new HttpError(401, 'Please sign in to BizBoost.');
  return m;
}
export async function requireAdmin(env, req) {
  const m = await requireMember(env, req);
  if (!m.isAdmin) throw new HttpError(403, 'Administrators only.');
  return m;
}
export const __test = { hmac, b64u };
