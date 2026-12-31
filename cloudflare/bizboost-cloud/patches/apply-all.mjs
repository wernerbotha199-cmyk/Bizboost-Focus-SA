// Usage: node patches/apply-all.mjs <live-index.js> <patched-index.js>
// Applies 004 (contacts sync), 005 (Studio), 006 (Design AI button) and 007 (prompt help) to a copy of the live bizboost-cloud script.
import { readFileSync, writeFileSync } from 'node:fs';
import { applyPatch as p4 } from './004-contact-sync.mjs';
import { applyPatch as p5 } from './005-studio.mjs';
import { applyPatch as p6 } from './006-design-ai-widget.mjs';
import { applyPatch as p7 } from './007-prompt-help.mjs';
import { applyPatch as p8 } from './008-studio-sso.mjs';
import { applyPatch as p9 } from './009-manual-page.mjs';
import { applyPatch as p10 } from './010-issue-pages.mjs';
const [inp, outp] = process.argv.slice(2);
if (!inp || !outp) { console.error('usage: node apply-all.mjs <live.js> <out.js>'); process.exit(1); }
let s = readFileSync(inp, 'utf8');
for (const [n, f] of [['004 sync', p4], ['005 studio', p5], ['006 design AI', p6], ['007 prompt help', p7], ['008 studio sso', p8], ['009 manual page', p9], ['010 issue pages', p10]]) { const r = f(s); s = r.out; console.log(n + ': ' + r.report.join(', ')); }
writeFileSync(outp, s);
console.log('wrote', outp, s.length, 'bytes');
