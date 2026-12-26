// ---- BizBoost Studio: template editor with AI chat, uploads, knowledge and free web search ----
const ST_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const ST_SYS = "You edit one HTML fragment or page for a small-business newsletter. Apply ONLY the change the user asks for. Keep every other tag, class, style, link, and text exactly as given. Placeholders like [[IMG_0]] stand for pictures: keep them unchanged unless asked to move or remove them. Reply with JSON: {\"reply\": short plain sentence saying what you changed, \"html\": the full edited HTML}.";
function stStrip(html) {
  const imgs = [];
  const out = String(html).replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+\/=]+/g, (m) => { imgs.push(m); return "[[IMG_" + (imgs.length - 1) + "]]"; });
  return { out, imgs };
}
function stRestore(html, imgs) { return String(html).replace(/\[\[IMG_(\d+)\]\]/g, (m, i) => imgs[+i] || m); }
async function stEnsure(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS _studio_docs (id TEXT PRIMARY KEY, name TEXT, html TEXT, updated TEXT, by TEXT)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS _studio_knowledge (id TEXT PRIMARY KEY, title TEXT, text TEXT, created TEXT, by TEXT)").run();
}
const stId = () => Array.from(crypto.getRandomValues(new Uint8Array(8))).map((x) => x.toString(16).padStart(2, "0")).join("");
const stNow = () => new Date().toISOString();
async function stKnowledge(env, q) {
  const rows = (await env.DB.prepare("SELECT title,text FROM _studio_knowledge ORDER BY created DESC LIMIT 40").all()).results;
  const words = String(q || "").toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  const scored = rows.map((r) => ({ r, s: words.reduce((n, w) => n + (((r.title + " " + r.text).toLowerCase().indexOf(w) >= 0) ? 1 : 0), 0) })).sort((a, b) => b.s - a.s).slice(0, 3);
  return scored.filter((x) => x.s > 0).map((x) => x.r.title + ": " + String(x.r.text).slice(0, 1500)).join("\n---\n");
}
async function stSearch(q) {
  const r = await fetch("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(String(q).slice(0, 200)), { headers: { "user-agent": "Mozilla/5.0 (compatible; BizBoostStudio)" } });
  const t = await r.text();
  const out = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();
  while ((m = re.exec(t)) && out.length < 5) {
    let u = m[1]; const q2 = /uddg=([^&]+)/.exec(u); if (q2) u = decodeURIComponent(q2[1]);
    out.push({ title: clean(m[2]), url: u, snippet: clean(m[3]) });
  }
  return out;
}
async function studioChat(env, body) {
  const message = String(body.message || "").slice(0, 2000);
  if (!message) throw new Error("Say what to change.");
  const frag = String(body.selection || "") || String(body.html || "");
  if (!frag) throw new Error("Nothing to edit yet. Load or paste a template first.");
  const { out, imgs } = stStrip(frag);
  if (out.length > 28000) throw new Error("This part is too big for the AI. Click one section to edit just that part.");
  let ctx = "";
  if (body.knowledge !== false) { const k = await stKnowledge(env, message); if (k) ctx += "\nKNOWLEDGE:\n" + k; }
  let sources = [];
  if (body.search) { try { sources = await stSearch(message); } catch (_) { } if (sources.length) ctx += "\nWEB RESULTS:\n" + sources.map((s) => s.title + " - " + s.snippet + " (" + s.url + ")").join("\n"); }
  const r = await env.AI.run(ST_MODEL, {
    messages: [{ role: "system", content: ST_SYS }, { role: "user", content: "REQUEST: " + message + ctx + "\n\nHTML:\n" + out }],
    response_format: { type: "json_schema", json_schema: { type: "object", properties: { reply: { type: "string" }, html: { type: "string" } }, required: ["reply", "html"] } },
    max_tokens: 8000
  });
  let o = r && r.response; if (typeof o === "string") { try { o = JSON.parse(o); } catch (_) { o = null; } }
  if (!o || !o.html) throw new Error("The AI answered in the wrong format. Try again or edit by hand.");
  return { reply: String(o.reply || "Done."), html: stRestore(o.html, imgs), selection: !!body.selection, sources };
}
async function studioRoute(env, req, p, ctx, body) {
  const staff = ctx.auth && (ctx.auth.role === "admin" || ctx.auth.role === "team");
  if (p === "/studio" && req.method === "GET") return new Response(ST_PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  if (!p.startsWith("/api/bizboost/studio/")) return null;
  if (!staff) throw new HttpError(403, "Team members only.");
  await stEnsure(env);
  const by = String(ctx.auth.email || "");
  if (p === "/api/bizboost/studio/chat" && req.method === "POST") return json2(200, await studioChat(env, body));
  if (p === "/api/bizboost/studio/write" && req.method === "POST") {
    const q = String(body.prompt || "").slice(0, 1500);
    if (!q) throw new HttpError(400, "Say what to write.");
    let k = ""; try { k = await stKnowledge(env, q); } catch (_) { }
    const r = await env.AI.run(ST_MODEL, { messages: [{ role: "system", content: "You write short, friendly, plain-English copy for small South African businesses. Reply with only the text, no quotes or preamble." }, { role: "user", content: q + (body.current ? "\n\nCurrent text:\n" + String(body.current).slice(0, 3000) : "") + (k ? "\n\nKnowledge:\n" + k : "") }], max_tokens: 800 });
    return json2(200, { text: String(r && r.response || "").trim() });
  }
  if (p === "/api/bizboost/studio/search" && req.method === "POST") return json2(200, { results: await stSearch(body.q || "") });
  if (p === "/api/bizboost/studio/extract" && req.method === "POST") {
    const bytes = Uint8Array.from(atob(String(body.base64 || "")), (c) => c.charCodeAt(0));
    const res = await env.AI.toMarkdown([{ name: String(body.name || "file.pdf"), blob: new Blob([bytes]) }]);
    return json2(200, { text: String(res && res[0] && res[0].data || "").slice(0, 60000) });
  }
  if (p === "/api/bizboost/studio/knowledge") {
    if (req.method === "GET") return json2(200, { items: (await env.DB.prepare("SELECT id,title,substr(text,1,200) preview,created FROM _studio_knowledge ORDER BY created DESC LIMIT 100").all()).results });
    if (req.method === "POST") { const id = stId(); await env.DB.prepare("INSERT INTO _studio_knowledge (id,title,text,created,by) VALUES (?,?,?,?,?)").bind(id, String(body.title || "Untitled").slice(0, 120), String(body.text || "").slice(0, 60000), stNow(), by).run(); return json2(200, { id }); }
    if (req.method === "DELETE") { await env.DB.prepare("DELETE FROM _studio_knowledge WHERE id=?").bind(String(body.id || ctx.query.id || "")).run(); return json2(200, { ok: true }); }
  }
  if (p === "/api/bizboost/studio/docs") {
    if (req.method === "GET") {
      if (ctx.query.id) { const d = await env.DB.prepare("SELECT * FROM _studio_docs WHERE id=?").bind(ctx.query.id).first(); return json2(200, d || {}); }
      return json2(200, { items: (await env.DB.prepare("SELECT id,name,updated FROM _studio_docs ORDER BY updated DESC LIMIT 100").all()).results });
    }
    if (req.method === "POST") {
      const id = String(body.id || stId());
      await env.DB.prepare("INSERT INTO _studio_docs (id,name,html,updated,by) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, html=excluded.html, updated=excluded.updated, by=excluded.by").bind(id, String(body.name || "Untitled").slice(0, 120), String(body.html || "").slice(0, 8000000), stNow(), by).run();
      return json2(200, { id });
    }
  }
  if (p === "/api/bizboost/studio/template" && req.method === "GET") {
    const e = await env.DB.prepare("SELECT data FROM newsletter_editions WHERE status='published' ORDER BY edition_no DESC LIMIT 1").first();
    let d = {}; try { d = JSON.parse(e.data); if (typeof d === "string") d = JSON.parse(d); } catch (_) { }
    const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const biz = (d.businesses || []).map((b) => '<section class="biz"><h2>' + esc(b.n) + '</h2><p><b>' + esc(b.h) + '</b></p><p>' + esc(b.d) + '</p><ul>' + (b.bul || []).map((x) => "<li><b>" + esc(x[0]) + ":</b> " + esc(x[1]) + "</li>").join("") + "</ul><p>" + esc([b.ph, b.em, b.web].filter(Boolean).join(" · ")) + "</p></section>").join("");
    const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;padding:16px;color:#25113f}h1{color:#7b3fe4}.biz{border:1px solid #e3d9f7;border-radius:12px;padding:14px;margin:14px 0}</style></head><body><header><h1>' + esc(d.hero && d.hero.title) + "</h1><p>" + esc(d.hero && d.hero.text) + '</p></header><section><h2>' + esc(d.editor && d.editor.title) + "</h2><p>" + esc(d.editor && d.editor.text) + "</p></section>" + biz + "</body></html>";
    return json2(200, { html });
  }
  return null;
}
