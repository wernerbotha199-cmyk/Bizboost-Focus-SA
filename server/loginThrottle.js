// Per-account sign-in throttle (on top of the per-IP rate limit): 5 failures locks that email for 15 minutes.
const MAX = 5, WINDOW = 15 * 60 * 1000;
const fails = new Map();
const key = req => String(req.body?.email || '').toLowerCase().slice(0, 160);
setInterval(() => { const now = Date.now(); for (const [k, v] of fails) if (v.until < now && now - v.first > WINDOW) fails.delete(k); }, 5 * 60 * 1000).unref();

export function loginThrottle(req, res, next) {
  if (req.method !== 'POST' || req.path !== '/login') return next();
  const k = key(req); if (!k) return next();
  const e = fails.get(k), now = Date.now();
  if (e?.until > now) return res.status(429).json({ error: 'Too many sign-in attempts. Please try again in 15 minutes.' });
  res.on('finish', () => {
    if (res.statusCode === 200) return void fails.delete(k);
    if (res.statusCode !== 401) return;
    const cur = fails.get(k); const t = Date.now();
    const f = !cur || t - cur.first > WINDOW ? { n: 1, first: t, until: 0 } : { ...cur, n: cur.n + 1 };
    if (f.n >= MAX) f.until = t + WINDOW;
    fails.set(k, f);
  });
  next();
}
export const resetLoginThrottle = () => fails.clear();
