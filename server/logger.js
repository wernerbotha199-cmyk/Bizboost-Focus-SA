// Structured JSON request logging with a request id. No query strings, bodies, cookies or IPs are logged.
import crypto from 'node:crypto';

export const log = (level, msg, extra = {}) => {
  if (process.env.NODE_ENV === 'test' && !process.env.LOG_IN_TEST) return;
  process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), level, msg, ...extra }) + '\n');
};

export function requestLogger(req, res, next) {
  const id = /^[A-Za-z0-9-]{8,64}$/.test(req.headers['x-request-id'] || '') ? req.headers['x-request-id'] : crypto.randomUUID();
  req.id = id; res.setHeader('x-request-id', id);
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    if (req.path === '/api/health' || req.path === '/api/ready') return;
    log(res.statusCode >= 500 ? 'error' : 'info', 'request', { id, method: req.method, path: req.originalUrl.split('?')[0], status: res.statusCode, ms: Math.round(Number(process.hrtime.bigint() - start) / 1e6), user: req.user?.id ?? null });
  });
  next();
}
