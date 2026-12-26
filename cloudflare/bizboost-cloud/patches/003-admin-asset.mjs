// Serves the admin front-end bundle with the "Upload an issue" block, via a zone route
// on bizboost-sa.online/assets/main-Dk_NGOs8.js. Fails safe to the original file.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const HELPER = readFileSync(join(here, '../src/admin-asset-patch.js'), 'utf8');
const ANCHOR_FN = 'var index_default = {\n  async fetch(req, env2, exec) {';
const ANCHOR_ROUTE = '    const store = new Store(env2.DB);\n    const ctx = { env: env2, exec,';
const ROUTE = '    if (p === NL_ASSET && req.method === "GET") { try { return await serveAdminAsset(req); } catch (_) { return fetch("https://bizboost-dev.pages.dev" + NL_ASSET); } }\n';
export function applyPatch(src) {
  if (src.includes('serveAdminAsset(req)')) return { out: src, report: ['admin asset: already patched'] };
  for (const a of [ANCHOR_FN, ANCHOR_ROUTE]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  let out = src.replace(ANCHOR_FN, () => HELPER + '\n' + ANCHOR_FN);
  out = out.replace(ANCHOR_ROUTE, () => ROUTE + ANCHOR_ROUTE);
  return { out, report: ['admin asset: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
