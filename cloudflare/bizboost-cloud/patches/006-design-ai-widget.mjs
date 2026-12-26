// Adds the floating "Design AI" button to every admin screen by appending a widget to the served admin bundle.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
export const WIDGET = readFileSync(join(here, '../src/design-ai-widget.js'), 'utf8');
const ANCHOR = '  headers["cache-control"] = "no-cache";\n  return new Response(out, { headers });';
export function applyPatch(src) {
  if (src.includes('const DESIGN_WIDGET')) return { out: src, report: ['widget: already patched'] };
  if (src.split(ANCHOR).length !== 2) throw new Error('anchor not found exactly once');
  const out = src.replace(ANCHOR, () => '  if (out !== src || true) { out = out + "\\n" + DESIGN_WIDGET; headers["x-bb-widget"] = "design-ai"; }\n' + ANCHOR)
    .replace('async function serveAdminAsset(req) {', () => 'const DESIGN_WIDGET = ' + JSON.stringify(WIDGET) + ';\nasync function serveAdminAsset(req) {');
  return { out, report: ['widget: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
