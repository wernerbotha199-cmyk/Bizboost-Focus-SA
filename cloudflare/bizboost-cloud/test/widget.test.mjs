import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { applyPatch } from '../patches/006-design-ai-widget.mjs';
const base = readFileSync(new URL('../src/admin-asset-patch.js', import.meta.url), 'utf8');
const { out } = applyPatch(base);
assert.ok(out.includes('DESIGN_WIDGET') && applyPatch(out).report[0].includes('already'));
// run the patched function against a fake fetch and check the served bundle still parses
const orig = 'var S={authStore:{}};console.log(1);';
globalThis.fetch = async () => ({ ok: true, text: async () => orig });
const fn = new Function('Response', out.replace(/^export /gm, '') + '\nreturn serveAdminAsset;')(class { constructor(b, i) { this.b = b; this.h = i.headers; } });
const res = await fn({});
assert.ok(res.b.startsWith(orig) && res.h['x-bb-widget'] === 'design-ai');
new Function(res.b);
console.log('widget test ok');
