// Fixes the weekly newsletter build on the deployed `bizboost-cloud` Worker.
//
// Root cause: the PocketBase-hooks -> Workers transpiler turns every callback into an
// `async` function. That is fine for its own helpers (__H.map, __H.forEach await each
// result) but NOT for the native `Array.from(src, mapFn)`, which does not await.
// In newsletter_games.js this made the Sudoku index list and the word-search grid arrays
// of Promises, so the cron job died with "row.join is not a function" every hour.
//
// Fix: make those two mapper callbacks synchronous (they contain no awaitable work).
export const REPLACEMENTS = [
  {
    name: 'sudoku index list',
    from: 'await Array.from({\n        length: 81\n      }, async (_, i) => i)',
    to: 'await Array.from({\n        length: 81\n      }, (_, i) => i)',
  },
  {
    name: 'word-search grid rows',
    from: 'await Array.from({\n        length: N\n      }, async () => await (await Array(N)).fill(""))',
    to: 'await Array.from({\n        length: N\n      }, () => Array(N).fill(""))',
  },
];

export function applyPatch(src) {
  let out = src;
  const report = [];
  for (const r of REPLACEMENTS) {
    const n = out.split(r.from).length - 1;
    const already = out.split(r.to).length - 1;
    if (n === 1) { out = out.replace(r.from, () => r.to); report.push(`${r.name}: patched`); }
    else if (n === 0 && already === 1) report.push(`${r.name}: already patched`);
    else throw new Error(`${r.name}: expected exactly 1 match, found ${n}`);
  }
  return { out, report };
}

// CLI: node patches/001-newsletter-games.mjs <in.js> <out.js>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out);
  console.log(report.join('\n'));
}
