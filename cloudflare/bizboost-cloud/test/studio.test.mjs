import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { helper, applyPatch } from '../patches/005-studio.mjs';
const code = helper() + '\nreturn { stStrip, stRestore, studioChat, studioRoute, ST_PAGE };';
class HttpError extends Error { constructor(s, m) { super(m); this.status = s; } }
const json2 = (s, o) => ({ status: s, body: o });
const F = new Function('HttpError', 'json2', code)(HttpError, json2);
const img = 'data:image/png;base64,AAAA';
const s = F.stStrip('<img src="' + img + '"><p>Hi</p>');
assert.ok(s.out.includes('[[IMG_0]]') && !s.out.includes('base64'));
assert.strictEqual(F.stRestore(s.out, s.imgs), '<img src="' + img + '"><p>Hi</p>');
const seen = [];
const env = {
  DB: { prepare: () => ({ run: async () => ({}), all: async () => ({ results: [{ title: 'Hours', text: 'We open 8 to 5 weekdays' }] }), bind() { return this; }, first: async () => null }) },
  AI: { run: async (m, a) => { seen.push(a.messages[1].content); return { response: { reply: 'Made it red', html: '<img src="[[IMG_0]]"><p style="color:red">Hi</p>' } }; } }
};
const r = await F.studioChat(env, { message: 'make the text red, opening hours?', html: '<img src="' + img + '"><p>Hi</p>' });
assert.ok(r.html.includes(img) && r.html.includes('red'));
assert.ok(seen[0].includes('KNOWLEDGE') && !seen[0].includes('base64'));
await assert.rejects(() => F.studioRoute(env, { method: 'POST' }, '/api/bizboost/studio/chat', { auth: { role: 'owner' } }, {}), /Team members only/);
const page = await F.studioRoute(env, { method: 'GET' }, '/studio', {}, {});
assert.ok(page.headers && page.status !== 500);
// patch anchors
const src = 'x\nvar index_default = {\n  async fetch(req, env2, exec) {\n y\n      if (p === "/api/bizboost/design/image" && req.method === "POST") {\n z';
const o = applyPatch(src).out; assert.ok(o.includes('studioRoute(env2') && applyPatch(o).report[0].includes('already'));
console.log('studio test ok');
