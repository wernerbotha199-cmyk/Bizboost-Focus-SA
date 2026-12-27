// Adds a "Website builder" button to the member dashboard's Quick links, only for members who are activated for the builder.
// The compiled front-end source is gone, so the already-deployed bundle is patched on the fly. If any anchor does not match
// exactly once, or anything fails, the unmodified bundle is served instead (the site is never broken by this).
export const ASSET = '/assets/main-Dk_NGOs8.js';
const A_FN = 'function Mc(){var o,c;';
const A_LINK = 'e.jsx(Ae,{to:"/growth-partner",kind:"outline",className:"full",children:"Growth Partner programme"}),';
const COMPONENT = 'function BbBuilderLink(){const[ok,setOk]=d.useState(!1);d.useEffect(()=>{let a=!0;try{fetch("/api/sites/me",{headers:{authorization:"Bearer "+S.authStore.token}}).then(r=>r.ok?r.json():null).then(j=>{a&&j&&j.access&&j.access.canBuild&&setOk(!0)}).catch(()=>{})}catch(_){}return()=>{a=!1}},[]);return ok?e.jsx("a",{className:"full",href:"/builder",children:"Website builder"}):null}';
const once = (s, a) => s.split(a).length === 2;
export function patchBundle(src) {
  if (src.includes('BbBuilderLink')) return null;
  if (!once(src, A_FN) || !once(src, A_LINK)) return null;
  return src.replace(A_LINK, () => A_LINK + 'e.jsx(BbBuilderLink,{}),').replace(A_FN, () => COMPONENT + A_FN);
}
export async function serveBundle(env, req) {
  let up;
  try { up = env.CLOUD ? await env.CLOUD.fetch(new Request('https://bizboost-sa.online' + ASSET)) : null; } catch { up = null; }
  if (!up || !up.ok) up = await fetch('https://bizboost-dev.pages.dev' + ASSET);
  if (!up.ok) return up;
  const src = await up.text();
  let out = src; const headers = new Headers(up.headers); headers.delete('content-length'); headers.delete('content-encoding'); headers.set('cache-control', 'no-cache');
  try { const p = patchBundle(src); if (p) { out = p; headers.set('x-bb-patch2', 'builder-link'); } } catch { out = src; }
  return new Response(out, { headers });
}
