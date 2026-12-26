// ---- BizBoost: manual newsletter upload (Rentia + Christo only) ----
const NL_UPLOADERS = ["emmarentia299@gmail.com", "wernerbotha199@gmail.com", "christowernerbotha@gmail.com", "bothachristo198@gmail.com"];
const NL_SYSTEM = "You turn a weekly small-business newsletter (supplied as text, with [IMG n] markers where pictures sit) into JSON for a website. Use the document's own wording and facts. Every advertised business or promotion becomes one entry in businesses, including mascot or brand features; never invent or merge or drop one. For EVERY business fill n (name), c (2-3 word category, e.g. Energy, Services), h (the headline line), d (the one-sentence description), i (one fitting emoji), bul (every 'Label: text' line as [label, text] pairs) and img (the number of the [IMG n] marker closest after its text). Copy phone numbers as written in the document, in local format like 064 629 5769; ph is the call number, wa the WhatsApp number, em e-mail, web website. hero.title and hero.text come from the newsletter title and tagline. Return only JSON.";
const NL_SCHEMA = {
  type: "object",
  properties: {
    hero: { type: "object", properties: { badge: { type: "string" }, title: { type: "string" }, text: { type: "string" } }, required: ["title", "text"] },
    editor: { type: "object", properties: { title: { type: "string" }, text: { type: "string" } } },
    businesses: { type: "array", items: { type: "object", properties: {
      n: { type: "string" }, c: { type: "string" }, h: { type: "string" }, d: { type: "string" }, i: { type: "string" },
      bul: { type: "array", items: { type: "array", items: { type: "string" } } },
      ph: { type: "string" }, wa: { type: "string" }, em: { type: "string" }, web: { type: "string" }, img: { type: "integer" } },
      required: ["n", "c", "h", "d", "i", "bul", "img"] } },
    tips: { type: "array", items: { type: "object", properties: { t: { type: "string" }, b: { type: "string" } } } },
    visibility: { type: "object", properties: { t: { type: "string" }, b: { type: "string" } } },
    cta: { type: "object", properties: { title: { type: "string" }, text: { type: "string" } } }
  },
  required: ["hero", "businesses"]
};
function nlHtmlToText(html) {
  const imgs = [];
  let h = String(html).replace(/<(script|style|head|svg)[\s\S]*?<\/\1>/gi, " ");
  h = h.replace(/<img\b[^>]*>/gi, (tag) => {
    const m = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag);
    const alt = (/\balt\s*=\s*["']([^"']*)["']/i.exec(tag) || [])[1] || "";
    if (!m) return " ";
    const src = m[1];
    if (!(/^https?:\/\//i.test(src) || (/^data:image\//i.test(src) && src.length < 400000))) return " ";
    imgs.push(src);
    return "\n[IMG " + (imgs.length - 1) + (alt ? " alt: " + alt.slice(0, 80) : "") + "]\n";
  });
  h = h.replace(/<a\b[^>]*href\s*=\s*["']((?:https?:|mailto:|tel:)[^"']+)["'][^>]*>/gi, " [link: $1] ");
  h = h.replace(/<\/?(p|div|br|li|tr|h[1-6]|section|article|table|ul|ol|header|footer)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  h = h.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  h = h.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
  return { text: h, imgs };
}
async function newsletterUpload(env, body, who, req, exec) {
  const name = String(body.filename || "issue").slice(0, 120);
  let text = "", imgs = [];
  if (body.pdf) {
    if (String(body.pdf).length > 14e6) throw new HttpError(413, "That file is over 10 MB.");
    const bin = Uint8Array.from(atob(String(body.pdf)), (c) => c.charCodeAt(0));
    const out = await env.AI.toMarkdown([{ name: name, blob: new Blob([bin], { type: "application/pdf" }) }]);
    text = String((out && out[0] && out[0].data) || "").trim();
  } else if (body.html) {
    if (String(body.html).length > 9e6) throw new HttpError(413, "That file is over 9 MB.");
    const r = nlHtmlToText(body.html);
    text = r.text; imgs = r.imgs;
  } else throw new HttpError(400, "Choose a PDF or HTML file first.");
  if (text.length < 80) throw new HttpError(422, "I could not read any text in that file.");
  let ai;
  try {
    ai = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: [{ role: "system", content: NL_SYSTEM }, { role: "user", content: text.slice(0, 26000) }],
      response_format: { type: "json_schema", json_schema: NL_SCHEMA }, max_tokens: 4000, temperature: 0.2
    });
  } catch (err) {
    throw new HttpError(502, "The AI reader is busy. Please try again in a minute.");
  }
  let j = ai && ai.response;
  if (typeof j === "string") { try { j = JSON.parse(j); } catch { j = null; } }
  if (!j || !j.hero || !Array.isArray(j.businesses) || !j.businesses.length) throw new HttpError(422, "I could not find the businesses in that file. Please check it and try again.");
  const cur = await env.DB.prepare("SELECT id, week_key, edition_no, data, title FROM newsletter_editions WHERE status = 'published' ORDER BY week_key DESC LIMIT 1").first();
  if (!cur) throw new HttpError(409, "There is no published issue to replace yet.");
  let raw = String(cur.data || ""), base = null;
  try { base = JSON.parse(raw); if (typeof base === "string") base = JSON.parse(base); } catch { base = null; }
  if (!base) throw new HttpError(500, "The current issue could not be read.");
  const keepStr = (v, n) => (v == null ? "" : String(v).trim().slice(0, n));
  const biz = j.businesses.slice(0, 24).map((b) => {
    const o = { n: keepStr(b.n, 120) };
    if (b.c) o.c = keepStr(b.c, 60);
    if (b.h) o.h = keepStr(b.h, 200);
    if (b.d) o.d = keepStr(b.d, 600);
    o.i = keepStr(b.i, 8) || "\u{1F4BC}";
    if (Array.isArray(b.bul)) o.bul = b.bul.filter((x) => Array.isArray(x) && x.length >= 2).slice(0, 6).map((x) => [keepStr(x[0], 60), keepStr(x[1], 300)]);
    ["ph", "wa", "em", "web"].forEach((k) => { if (b[k]) o[k] = keepStr(b[k], 200); });
    if (Number.isInteger(b.img) && imgs[b.img]) o.img = imgs[b.img];
    return o;
  }).filter((b) => b.n);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS _nl_images (id TEXT PRIMARY KEY, mime TEXT, b64 TEXT, created TEXT)").run();
  for (const b of biz) {
    const m = b.img && /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(b.img);
    if (m) {
      const id = crypto.randomUUID().replace(/-/g, "");
      await env.DB.prepare("INSERT INTO _nl_images (id, mime, b64, created) VALUES (?,?,?,?)").bind(id, m[1], m[2], new Date().toISOString()).run();
      b.img = "/api/bizboost/newsletter/img/" + id;
    }
  }
  if (!biz.length) throw new HttpError(422, "No businesses were found in that file.");
  const data = Object.assign({}, base, {
    hero: Object.assign({}, base.hero || {}, { badge: keepStr(j.hero.badge, 80) || (base.hero && base.hero.badge) || "", title: keepStr(j.hero.title, 160), text: keepStr(j.hero.text, 600) }),
    businesses: biz,
    upload: { name: name, by: who, at: new Date().toISOString() }
  });
  if (j.editor && j.editor.text) data.editor = { title: keepStr(j.editor.title, 80) || "From the editor", text: keepStr(j.editor.text, 1500) };
  if (Array.isArray(j.tips) && j.tips.length) data.tips = j.tips.slice(0, 6).map((t) => ({ t: keepStr(t.t, 120), b: keepStr(t.b, 400) })).filter((t) => t.t);
  if (j.visibility && j.visibility.b) data.visibility = { t: keepStr(j.visibility.t, 80) || "Weekly Visibility Tip", b: keepStr(j.visibility.b, 500) };
  if (j.cta && j.cta.title) data.cta = { title: keepStr(j.cta.title, 160), text: keepStr(j.cta.text, 300) };
  const now = new Date().toISOString();
  const title = "Edition " + cur.edition_no + " \u2014 " + String(data.hero.title).slice(0, 70);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS _newsletter_upload_log (id INTEGER PRIMARY KEY AUTOINCREMENT, created TEXT, by TEXT, filename TEXT, edition_id TEXT, prev_data TEXT, prev_title TEXT)").run();
  await env.DB.prepare("INSERT INTO _newsletter_upload_log (created, by, filename, edition_id, prev_data, prev_title) VALUES (?,?,?,?,?,?)").bind(now, who, name, cur.id, raw, cur.title).run();
  const store = raw.charAt(0) === '"' ? JSON.stringify(JSON.stringify(data)) : JSON.stringify(data);
  await env.DB.prepare("UPDATE newsletter_editions SET data = ?, title = ?, source = 'upload', note = ?, generated_at = ?, updated = ? WHERE id = ?")
    .bind(store, title, "Built from the uploaded file " + name + " by " + who + ".", now, now.replace("T", " "), cur.id).run();
  let games = false;
  try {
    const r = await index_default.fetch(new Request("https://internal/api/bizboost/newsletter/generate", {
      method: "POST", headers: { "content-type": "application/json", authorization: req.headers.get("authorization") || "" },
      body: JSON.stringify({ week_key: cur.week_key, parts: ["games"], shuffle: true, publish: true, ai: false })
    }), env, exec);
    games = r.ok;
  } catch (_) { games = false; }
  return { ok: true, week_key: cur.week_key, edition_no: cur.edition_no, businesses: biz.length, images: biz.filter((b) => b.img).length, games: games };
}

async function newsletterImage(env, id) {
  const r = await env.DB.prepare("SELECT mime, b64 FROM _nl_images WHERE id = ?").bind(String(id)).first().catch(() => null);
  if (!r) return new Response("Not found", { status: 404 });
  const bin = Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0));
  return new Response(bin, { headers: { "content-type": r.mime, "cache-control": "public, max-age=31536000, immutable" } });
}
