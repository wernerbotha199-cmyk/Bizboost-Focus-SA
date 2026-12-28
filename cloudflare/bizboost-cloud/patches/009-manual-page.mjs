// Serves the staff training manual (stored in D1 `_manual`) at an unlisted address.
// Needs zone routes bizboost-sa.online/manual/* and www.bizboost-sa.online/manual/* -> bizboost-cloud.
// The address key is not kept in the repo: pass it as MANUAL_KEY when applying.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ANCHOR = '      if (p === "/api/bizboost/design/image" && req.method === "POST") {';
export function applyPatch(src, key = process.env.MANUAL_KEY) {
  if (src.includes("FROM _manual WHERE")) return { out: src, report: ['manual page: already patched'] };
  if (!/^[0-9a-f]{16,}$/.test(key || '')) return { out: src, report: ['manual page: skipped (set MANUAL_KEY)'] };
  if (src.split(ANCHOR).length !== 2) throw new Error('anchor not found exactly once');
  const route = `      if (p === "/manual/${key}" && req.method === "GET") {
        const d = await env2.DB.prepare("SELECT html FROM _manual WHERE id='current'").first().catch(() => null);
        return d ? new Response(d.html, { headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" } }) : new Response("Not found", { status: 404 });
      }
`;
  return { out: src.replace(ANCHOR, () => route + ANCHOR), report: ['manual page: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
