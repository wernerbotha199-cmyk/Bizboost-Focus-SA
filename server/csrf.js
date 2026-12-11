// CSRF protection (double-submit cookie). README "production work" item 4.
// Every API response sets a random bb_csrf cookie (readable by the site's own JS).
// POST/PUT/PATCH/DELETE must send the same value in the X-CSRF-Token header.
// Another website cannot read the cookie, so it cannot forge the header.
import crypto from 'node:crypto';

const COOKIE = 'bb_csrf';
const HEADER = 'x-csrf-token';
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
const cookieOpts = () => ({ httpOnly: false, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' });
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export function csrf(req, res, next) {
  let token = req.cookies?.[COOKIE];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) { token = crypto.randomBytes(32).toString('hex'); res.cookie(COOKIE, token, cookieOpts()); req.cookies[COOKIE] = undefined; }
  if (SAFE.has(req.method)) return next();
  // Requests that authenticate with an explicit Bearer header (not a cookie) cannot be forged cross-site.
  if (/^Bearer\s+/i.test(req.headers.authorization || '') && !req.cookies?.bb_session) return next();
  const sent = req.headers[HEADER];
  if (!sent || !req.cookies?.[COOKIE] || !same(sent, req.cookies[COOKIE])) return res.status(403).json({ error: 'Your session security check failed. Please refresh the page and try again.' });
  next();
}
