// Studio opens with the admin sign-in: refreshes the Studio page and Design AI widget from src/.
// Needs zone routes bizboost-sa.online/studio* and www.bizboost-sa.online/studio* -> bizboost-cloud.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const read = (f) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/' + f), 'utf8');
export function applyPatch(src) {
  if (src.includes('function adminTok()')) return { out: src, report: ['studio sso: already patched'] };
  let out = src;
  for (const [name, file] of [['ST_PAGE', 'studio-page.html'], ['DESIGN_WIDGET', 'design-ai-widget.js']]) {
    const line = new RegExp('^const ' + name + ' = .*;$', 'gm');
    if ((out.match(line) || []).length !== 1) throw new Error(name + ' line not found exactly once');
    out = out.replace(line, () => 'const ' + name + ' = ' + JSON.stringify(read(file)) + ';');
  }
  return { out, report: ['studio sso: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
