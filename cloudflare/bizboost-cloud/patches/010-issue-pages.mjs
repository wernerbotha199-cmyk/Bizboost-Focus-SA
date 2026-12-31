// Custom-designed newsletter issues. An edition whose data has page_url "/weekly/<slug>" is shown
// as that page (stored in D1 `_nl_pages`) instead of the built-in newsletter template.
// Needs zone routes bizboost-sa.online/weekly/* and www.bizboost-sa.online/weekly/* -> bizboost-cloud.
// Requires patch 003 (admin asset) on the target script.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROUTE_ANCHOR = '      if (p === "/api/bizboost/design/image" && req.method === "POST") {';
const ROUTE = `      const wk = /^\\/weekly\\/([a-z0-9-]{1,60})$/.exec(p);
      if (wk && req.method === "GET") {
        const d = await env2.DB.prepare("SELECT html FROM _nl_pages WHERE slug = ?").bind(wk[1]).first().catch(() => null);
        return d ? new Response(d.html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } }) : new Response("Not found", { status: 404 });
      }
`;

// Anchor inside the site bundle: the start of the newsletter view's render.
export const BUNDLE_FROM = 'return e.jsxs("div",{className:"bbnl",children:[e.jsxs("div",{className:"nl-wrap",children:[s,e.jsxs("header"';
export const BUNDLE_ADD = 'if(typeof a.page_url==="string"&&/^\\/weekly\\/[a-z0-9-]+$/.test(a.page_url))return e.jsxs("div",{className:"bbnl",style:{background:"rgba(0,0,0,.2)"},children:[s,e.jsx("iframe",{src:a.page_url,title:t.title,style:{display:"block",width:"100%",maxWidth:800,height:"80vh",margin:"0 auto",border:0},onLoad:ev=>{const f=ev.target;try{const b=f.contentDocument.body,fit=()=>{f.style.height=b.scrollHeight+"px"};fit();new ResizeObserver(fit).observe(b)}catch(_){}}})]});';

const ASSET_ANCHOR = '  headers["cache-control"] = "no-cache";\n  return new Response(out, { headers });';
const ASSET_STEP = `  const ipFrom = ${JSON.stringify(BUNDLE_FROM)};
  if (out.split(ipFrom).length === 2) out = out.replace(ipFrom, () => ${JSON.stringify(BUNDLE_ADD)} + ipFrom);
`;

export function applyPatch(src) {
  if (src.includes('FROM _nl_pages')) return { out: src, report: ['issue pages: already patched'] };
  for (const a of [ROUTE_ANCHOR, ASSET_ANCHOR]) if (src.split(a).length !== 2) throw new Error('anchor not found exactly once: ' + a.slice(0, 40));
  const out = src.replace(ROUTE_ANCHOR, () => ROUTE + ROUTE_ANCHOR).replace(ASSET_ANCHOR, () => ASSET_STEP + ASSET_ANCHOR);
  return { out, report: ['issue pages: patched'] };
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[3]) {
  const { out, report } = applyPatch(readFileSync(process.argv[2], 'utf8'));
  writeFileSync(process.argv[3], out); console.log(report.join('\n'));
}
