import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '../src/newsletter-upload.js'), 'utf8');
class HttpError extends Error { constructor(s, m) { super(m); this.status = s; } }
const calls = { sql: [], games: 0 };
const index_default = { async fetch(req) { calls.games++; return { ok: true }; } };
const mk = new Function('HttpError', 'index_default', 'Request', 'crypto', src + '\nreturn { newsletterUpload, nlHtmlToText };')(HttpError, index_default, Request, globalThis.crypto);
const html = process.env.SAMPLE_HTML ? readFileSync(process.env.SAMPLE_HTML, 'utf8') : '<h1>The Weekly Boost</h1><p>Welcome to Edition 3 with plenty of local news for you to read this week.</p><img src="https://x.test/a.jpg"><h2>SolvSolar</h2><p>Go solar, get a free aircon. Call 064 629 5769 today for details.</p>';
const t = mk.nlHtmlToText(html);
assert.ok(t.text.length > 80 && !/<script|<style/i.test(t.text));
const prevData = JSON.stringify(JSON.stringify({ hero: { title: 'old' }, businesses: [{ n: 'Old' }], play: { joke: {} }, sudoku: { p: '1' } }));
const env = {
  AI: { async run() { return { response: { hero: { title: 'New Title', text: 'Hi' }, businesses: [{ n: 'SolvSolar', c: 'Energy', ph: '064 629 5769', img: 0, bul: [['Promo', 'Free aircon']] }] } }; } },
  DB: { prepare(q) { return { bind(...a) { calls.sql.push([q, a]); return this; }, async first() { return { id: 'e1', week_key: '2026-12-24', edition_no: 3, data: prevData, title: 'Edition 3' }; }, async run() { return {}; } }; } }
};
const req = { headers: new Headers({ authorization: 'tok' }) };
const out = await mk.newsletterUpload(env, { filename: 'x.html', html }, 'a@b.c', req, {});
assert.equal(out.businesses, 1); assert.equal(out.games, true); assert.equal(calls.games, 1);
const upd = calls.sql.find(([q]) => q.startsWith('UPDATE'));
const stored = JSON.parse(JSON.parse(upd[1][0]));
assert.equal(stored.hero.title, 'New Title'); assert.deepEqual(stored.sudoku, { p: '1' }); assert.ok(stored.businesses[0].img === undefined || /^(https?:|\/api\/bizboost\/newsletter\/img\/)/.test(stored.businesses[0].img));
assert.ok(calls.sql.some(([q]) => q.startsWith('INSERT INTO _newsletter_upload_log')));
await assert.rejects(mk.newsletterUpload(env, {}, 'a', req, {}), /Choose a PDF or HTML/);
console.log('upload: ok', JSON.stringify(out));
// patch anchors
const { applyPatch } = await import('../patches/002-newsletter-upload.mjs');
const fake = 'x\nvar index_default = {\n  async fetch(req, env2, exec) {\n  y\n      if (p === "/api/bizboost/design/image" && req.method === "POST") {\nz';
const r2 = applyPatch(fake);
assert.ok(r2.out.includes('async function newsletterUpload') && r2.out.includes('newsletterImage(env2') && r2.out.includes('NL_UPLOADERS.indexOf(who)'));
assert.equal(applyPatch(r2.out).report[0], 'upload route: already patched');
await import('node:fs').then(fs => fs.writeFileSync('/tmp/patched-sample.mjs', r2.out.replace(/index_default/g, 'index_default').replace('x\n', 'class HttpError{};const json2=()=>0;')));
console.log('patch anchors: ok');
