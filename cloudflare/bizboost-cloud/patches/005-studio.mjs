// BizBoost Studio: /studio page + /api/bizboost/studio/* (AI chat editor, knowledge, free web search, docs).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
export function helper() {
  const page = readFileSync(join(here, '../src/studio-page.html'), 'utf8');
  return readFileSync(join(here, '../src/studio.js'), 'utf8') + '\nconst ST_PAGE = ' + JSON.stringify(page) + ';\n';
}
const AF = 'var index_default = {\n  async fetch(req, env2, exec) {';
const AR = '      if (p === "/api/bizboost/design/image" && req.method === "POST") {';
const ROUTE = '      { const stRes = await studioRoute(env2, req, p, ctx, body); if (stRes) return stRes; }\n';
export function applyPatch(src) {
  if (src.includes('studioRoute(env2')) return { out: src, report: ['studio: already patched'] };
  for (const a of [AF, AR]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  let out = src.replace(AF, () => helper() + '\n' + AF);
  out = out.replace(AR, () => ROUTE + AR);
  return { out, report: ['studio: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
