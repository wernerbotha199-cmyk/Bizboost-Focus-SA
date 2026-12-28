// Adds "Improve my prompt" and "What can I ask?" to the Design AI button and the Studio chat.
// Needs 005 (Studio) and 006 (Design AI button) already applied.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const read = (f) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/' + f), 'utf8');
const FN = 'var index_default = {\n  async fetch(req, env2, exec) {';
const CALL = '      { const stRes = await studioRoute(env2, req, p, ctx, body); if (stRes) return stRes; }\n';
const WIDGET_LINE = /^const DESIGN_WIDGET = .*;$/m;
const ROUTE = `      if (p === "/api/bizboost/studio/improve" && req.method === "POST") {
        if (!ctx.auth || (ctx.auth.role !== "admin" && ctx.auth.role !== "team")) throw new HttpError(403, "Team members only.");
        return json2(200, await phImprove(env2, body || {}));
      }
      if (p === "/studio" && req.method === "GET") return new Response(phPage(ST_PAGE), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
`;
// The page's own script contains "</body>" inside strings, so insert before the LAST one.
const PAGE_FN = 'const phPage = (h) => { const i = h.lastIndexOf("</body>"); return h.slice(0, i) + "<script>" + PH_STUDIO + "</script>" + h.slice(i); };\n';
export function applyPatch(src) {
  if (src.includes('phImprove(env2')) return { out: src, report: ['prompt help: already patched'] };
  for (const a of [FN, CALL]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  if ((src.match(new RegExp(WIDGET_LINE, 'gm')) || []).length !== 1) throw new Error('widget line not found exactly once');
  const helper = read('prompt-help.js') + PAGE_FN + 'const PH_STUDIO = ' + JSON.stringify(read('studio-help.js')) + ';\n';
  const out = src.replace(WIDGET_LINE, () => 'const DESIGN_WIDGET = ' + JSON.stringify(read('design-ai-widget.js')) + ';')
    .replace(FN, () => helper + '\n' + FN)
    .replace(CALL, () => ROUTE + CALL);
  return { out, report: ['prompt help: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
