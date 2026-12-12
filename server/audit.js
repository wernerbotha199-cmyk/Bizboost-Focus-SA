// Audit trail (CONTINUE.md: "Preserve auditability"). Records who did what, never request bodies or passwords.
import { db } from './db.js';

db.exec(`
CREATE TABLE IF NOT EXISTS audit_log (
 id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 event TEXT NOT NULL, user_id INTEGER, actor TEXT, method TEXT, path TEXT, status INTEGER, request_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at);
`);
const insert = db.prepare('INSERT INTO audit_log(event,user_id,actor,method,path,status,request_id) VALUES(?,?,?,?,?,?,?)');
export const record = (event, req, status, actor) => { try { insert.run(event, req.user?.id ?? null, actor ?? req.user?.email ?? null, req.method, req.originalUrl.split('?')[0], status, req.id ?? null); } catch {} };

// Every state-changing admin call.
export function auditAdmin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  res.on('finish', () => record('admin_action', req, res.statusCode));
  next();
}

// Sign-in, sign-up and sign-out outcomes.
export function auditAuth(req, res, next) {
  if (req.method !== 'POST') return next();
  const email = String(req.body?.email || '').toLowerCase().slice(0, 160);
  const name = req.path.replace('/', '');
  if (!['login', 'register', 'logout'].includes(name)) return next();
  res.on('finish', () => {
    const ok = res.statusCode < 400;
    record(ok ? name : `${name}_failed`, req, res.statusCode, name === 'logout' ? null : email);
  });
  next();
}

// Retention: drop entries older than AUDIT_RETENTION_DAYS (default 400).
export const pruneAudit = (days = Number(process.env.AUDIT_RETENTION_DAYS || 400)) => db.prepare("DELETE FROM audit_log WHERE at < datetime('now', ?)").run(`-${days} days`).changes;
