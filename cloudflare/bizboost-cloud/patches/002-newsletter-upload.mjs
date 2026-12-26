// Adds POST /api/bizboost/newsletter/upload to the deployed bizboost-cloud Worker.
// Pauses nothing by itself; builds the current published issue from a PDF/HTML upload,
// keeps a restore copy in _newsletter_upload_log, then re-rolls the automated games.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const HELPER = readFileSync(join(here, '../src/newsletter-upload.js'), 'utf8');
const ANCHOR_FN = 'var index_default = {\n  async fetch(req, env2, exec) {';
const ANCHOR_ROUTE = '      if (p === "/api/bizboost/design/image" && req.method === "POST") {';
const ROUTE = `      const nlImg = /^\\/api\\/bizboost\\/newsletter\\/img\\/([a-f0-9]{32})$/.exec(p);
      if (nlImg && req.method === "GET") return newsletterImage(env2, nlImg[1]);
`;
const ROUTE_UPLOAD = `      if (p === "/api/bizboost/newsletter/upload" && req.method === "POST") {
        const who = String(ctx.auth && ctx.auth.email || "").toLowerCase();
        if (!ctx.auth || ctx.auth.role !== "admin" || NL_UPLOADERS.indexOf(who) < 0) throw new HttpError(403, "Only Rentia and Christo can upload an issue.");
        return json2(200, await newsletterUpload(env2, body, who, req, exec));
      }
`;
export function applyPatch(src) {
  if (src.includes('newsletterUpload(env2')) return { out: src, report: ['upload route: already patched'] };
  for (const a of [ANCHOR_FN, ANCHOR_ROUTE]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  let out = src.replace(ANCHOR_FN, () => HELPER + '\n' + ANCHOR_FN);
  out = out.replace(ANCHOR_ROUTE, () => ROUTE + ROUTE_UPLOAD + ANCHOR_ROUTE);
  return { out, report: ['upload route: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
