// Adds the "Upload an issue" block to the admin Newsletter > Manual override panel
// of the deployed (minified) bizboost-sa.online front end: assets/main-*.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const COMPONENT = readFileSync(join(here, '../src/upload-issue.js'), 'utf8');
const A1 = 'function Rl(){var V;';
const A2 = 'children:u==="next"?"Preparing…":"Prepare next Thursday now"})]}),e.jsx("p",{style:{margin:"12px 0 0",fontSize:13.5,color:"#4d6076"},children:"AI writing can take up to a minute.';
const B2 = 'children:u==="next"?"Preparing…":"Prepare next Thursday now"})]}),e.jsx(BbUploadIssue,{notify:s,user:c}),e.jsx("p",{style:{margin:"12px 0 0",fontSize:13.5,color:"#4d6076"},children:"AI writing can take up to a minute.';
export function applyPatch(src) {
  if (src.includes('BbUploadIssue')) return { out: src, report: ['upload block: already patched'] };
  for (const a of [A1, A2]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  let out = src.replace(A2, () => B2).replace(A1, () => COMPONENT.replace(/\n/g, '') + A1);
  return { out, report: ['upload block: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
