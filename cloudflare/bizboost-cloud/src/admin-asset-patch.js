// Serves the admin front-end file with the "Upload an issue" block added.
// The compiled site source is gone, so the block is added to the deployed file on the fly.
// If anything does not match exactly, the untouched original is served instead.
const NL_ASSET = "/assets/main-Dk_NGOs8.js";
const NL_A1 = 'function Rl(){var V;';
const NL_A2 = 'children:u==="next"?"Preparing…":"Prepare next Thursday now"})]}),e.jsx("p",{style:{margin:"12px 0 0",fontSize:13.5,color:"#4d6076"},children:"AI writing can take up to a minute.';
const NL_B2 = 'children:u==="next"?"Preparing…":"Prepare next Thursday now"})]}),e.jsx(BbUploadIssue,{notify:s,user:c}),e.jsx("p",{style:{margin:"12px 0 0",fontSize:13.5,color:"#4d6076"},children:"AI writing can take up to a minute.';
const NL_COMPONENT = "function BbUploadIssue({ notify: s, user: c }) {  const ok = [\"emmarentia299@gmail.com\", \"wernerbotha199@gmail.com\", \"christowernerbotha@gmail.com\", \"bothachristo198@gmail.com\"].includes(String((c && c.email) || \"\").toLowerCase());  const [busy, setBusy] = d.useState(false);  if (!ok) return null;  const pick = async (ev) => {    const f = ev.target.files && ev.target.files[0];    ev.target.value = \"\";    if (!f || busy) return;    if (f.size > 9 * 1024 * 1024) { s(\"That file is over 9 MB. Please use a smaller one.\"); return; }    if (!window.confirm(\"Build this week\\u2019s issue from \\u201C\" + f.name + \"\\u201D? The current issue is saved first, and the games, jokes and reading stay in place.\")) return;    setBusy(true);    try {      const isPdf = /\\.pdf$/i.test(f.name) || f.type === \"application/pdf\";      let body;      if (isPdf) {        const buf = new Uint8Array(await f.arrayBuffer());        let bin = \"\";        for (let i = 0; i < buf.length; i += 32768) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));        body = { filename: f.name, pdf: btoa(bin) };      } else body = { filename: f.name, html: await f.text() };      const r = await S.send(\"/api/bizboost/newsletter/upload\", { method: \"POST\", body, ...pe });      s(\"Done. \" + r.businesses + \" businesses added\" + (r.images ? \" with \" + r.images + \" pictures\" : \"\") + (r.games ? \", games refreshed.\" : \", games kept.\"));      setTimeout(() => window.location.reload(), 1600);    } catch (m) { s(Ce(m)); }    setBusy(false);  };  return e.jsxs(\"div\", { style: { marginTop: 14, paddingTop: 14, borderTop: \"1px solid rgba(0,0,0,.08)\" }, children: [    e.jsx(\"b\", { style: { display: \"block\", marginBottom: 4 }, children: \"Upload an issue (PDF or HTML)\" }),    e.jsx(\"p\", { style: { margin: \"0 0 10px\", fontSize: 13.5, color: \"#4d6076\" }, children: \"For Rentia and Christo only. The businesses, pictures and wording are taken from your file and the games, jokes and reading stay as they are. AI reading can take up to a minute.\" }),    e.jsxs(\"label\", { className: \"crm-chip\", style: { display: \"flex\", alignItems: \"center\", justifyContent: \"center\", width: \"100%\", minHeight: 48, boxSizing: \"border-box\", cursor: busy ? \"wait\" : \"pointer\", opacity: busy ? .6 : 1 }, children: [      e.jsx(\"input\", { type: \"file\", accept: \".pdf,.html,.htm,application/pdf,text/html\", disabled: busy, onChange: pick, style: { position: \"absolute\", width: 1, height: 1, opacity: 0, pointerEvents: \"none\" } }),      busy ? \"Building from your file\\u2026\" : \"Choose a PDF or HTML file\"    ] })  ] });}";
async function serveAdminAsset(req) {
  const headers = { "content-type": "application/javascript", "x-content-type-options": "nosniff", "access-control-allow-origin": "*" };
  const orig = await fetch("https://bizboost-dev.pages.dev" + NL_ASSET, { cf: { cacheTtl: 300 } });
  if (!orig.ok) return orig;
  const src = await orig.text();
  let out = src;
  if (!src.includes("BbUploadIssue") && src.split(NL_A1).length === 2 && src.split(NL_A2).length === 2) {
    out = src.replace(NL_A2, () => NL_B2).replace(NL_A1, () => NL_COMPONENT + NL_A1);
    headers["x-bb-patch"] = "upload-issue";
  }
  headers["cache-control"] = "no-cache";
  return new Response(out, { headers });
}
