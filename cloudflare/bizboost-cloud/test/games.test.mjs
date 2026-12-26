// Reproduces the deployed (transpiled) wordsearch/sudoku index code and shows that the
// patch turns "row.join is not a function" into a working grid.
import assert from 'node:assert/strict';
import { applyPatch } from '../patches/001-newsletter-games.mjs';

const H = { async map(a, f) { const arr = Array.from(a || []); const o = []; for (let i = 0; i < arr.length; i++) o.push(await f(arr[i], i, arr)); return o; } };
const deployed = `
async function wordsearch(N) {
      const grid = await Array.from({
        length: N
      }, async () => await (await Array(N)).fill(""));
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!grid[i][j]) grid[i][j] = "A";
      return { rows: await H.map(grid, async (row) => await row.join("")) };
}
async function idx() {
      return await Array.from({
        length: 81
      }, async (_, i) => i);
}
return { wordsearch, idx };`;
const build = (src) => new Function('H', `return (async () => {${src}})()`)(H);

// two-snippet bundle: apply() requires each pattern exactly once
const { out, report } = applyPatch(deployed);
assert.deepEqual(report, ['sudoku index list: patched', 'word-search grid rows: patched']);
assert.equal(applyPatch(out).report.every(r => r.endsWith('already patched')), true);

const bad = await build(deployed);
await assert.rejects(bad.wordsearch(12), /row\.join is not a function/);
assert.ok((await bad.idx())[0] instanceof Promise, 'unpatched index list holds Promises');

const good = await build(out);
const ws = await good.wordsearch(12);
assert.equal(ws.rows.length, 12);
assert.ok(ws.rows.every(r => r === 'AAAAAAAAAAAA'));
assert.deepEqual((await good.idx()).slice(0, 3), [0, 1, 2]);
console.log('games patch: ok');
