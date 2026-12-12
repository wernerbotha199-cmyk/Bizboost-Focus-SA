// Consistent online backup of the SQLite database (safe while the site is running).
// Usage: npm run backup   (env: DATA_DIR, BACKUP_DIR default ./backups, BACKUP_KEEP default 14)
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(root, 'server', 'data');
const src = path.join(dataDir, 'bizboost.sqlite');
const outDir = path.resolve(process.env.BACKUP_DIR || path.join(root, 'backups'));
const keep = Number(process.env.BACKUP_KEEP || 14);
if (!fs.existsSync(src)) { console.error(`No database at ${src}`); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dest = path.join(outDir, `bizboost-${stamp}.sqlite`);
const db = new Database(src, { readonly: true });
await db.backup(dest);
db.close();
const check = new Database(dest, { readonly: true });
const ok = check.pragma('integrity_check', { simple: true }); check.close();
if (ok !== 'ok') { console.error('Backup failed integrity check:', ok); process.exit(1); }
const files = fs.readdirSync(outDir).filter(f => /^bizboost-.*\.sqlite$/.test(f)).sort();
for (const f of files.slice(0, Math.max(0, files.length - keep))) fs.rmSync(path.join(outDir, f));
console.log(`Backup OK: ${dest} (${(fs.statSync(dest).size / 1024).toFixed(0)} KB), keeping last ${keep}`);
