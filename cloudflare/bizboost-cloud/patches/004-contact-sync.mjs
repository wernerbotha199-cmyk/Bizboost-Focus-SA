// Two-way contacts <-> listings sync: POST /api/bizboost/contacts-sync (admin/team) and every cron tick.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const HELPER = readFileSync(join(here, '../src/contact-sync.js'), 'utf8').replace(/^export /gm, '');
const ANCHOR_FN = 'var index_default = {\n  async fetch(req, env2, exec) {';
const ANCHOR_ROUTE = '      if (p === "/api/bizboost/design/image" && req.method === "POST") {';
const ANCHOR_CRON = '    await hooks.flush();\n  }\n};\nasync function ensureSudo';
const ROUTE = `      if (p === "/api/bizboost/contacts-sync" && req.method === "POST") {
        if (!ctx.auth || (ctx.auth.role !== "admin" && ctx.auth.role !== "team")) throw new HttpError(403, "Team members only.");
        return json2(200, await runSync(env2, !(body && body.dry)));
      }
`;
export function applyPatch(src) {
  if (src.includes('runSync(env2')) return { out: src, report: ['sync: already patched'] };
  for (const a of [ANCHOR_FN, ANCHOR_ROUTE, ANCHOR_CRON]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  let out = src.replace(ANCHOR_FN, () => HELPER + '\n' + ANCHOR_FN);
  out = out.replace(ANCHOR_ROUTE, () => ROUTE + ANCHOR_ROUTE);
  out = out.replace(ANCHOR_CRON, () => '    await hooks.flush();\n    try { await runSync(env2, true); } catch (e) { console.log("sync: " + e); }\n  }\n};\nasync function ensureSudo');
  return { out, report: ['sync: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
