// Two-way sync between CRM contacts (crm_contacts) and directory listings (businesses).
// planSync is pure so it can be tested; runSync reads/writes D1 and keeps a restore log.
const CS_P = ["gauteng", "western-cape", "kwazulu-natal", "eastern-cape", "free-state", "limpopo", "mpumalanga", "north-west", "northern-cape"];
function csKey(s) { return String(s || "").toLowerCase().replace(/[™®©]/g, "").replace(/[^a-z0-9]+/g, ""); }
function csEmail(s) { return String(s || "").trim().toLowerCase(); }
function csIsTest(r) {
  const t = [r.name, r.company, r.email].join(" ");
  if (/^\s*zz\b/i.test(String(r.company || r.name || ""))) return true;
  if (r.sample === 1 || r.sample === true || r.demo === 1 || r.demo === true) return true;
  if (/\b(test|demo|e2e|offline|delete me)\b/i.test(t)) return true;
  return /@example\.com$|\.local$|@no-email/i.test(csEmail(r.email));
}
function csScore(r) { return ["description", "notes", "image", "logo", "website", "phone", "email", "city", "tagline", "services", "whatsapp"].reduce((n, k) => n + (r[k] ? 1 : 0), 0); }
function csMergeGroups(rows, keyOf) {
  const g = {};
  for (const r of rows) { const k = keyOf(r); if (k) (g[k] = g[k] || []).push(r); }
  const out = [];
  for (const k in g) {
    const list = g[k].slice().sort((a, b) => csScore(b) - csScore(a) || String(a.created).localeCompare(String(b.created)));
    const keep = list[0];
    const drop = list.slice(1).filter((d) => !csEmail(d.email) || !csEmail(keep.email) || csEmail(d.email) === csEmail(keep.email));
    if (drop.length) out.push({ keep, drop });
  }
  return out;
}
export function planSync(contacts, listings) {
  const cl = contacts.filter((c) => !csIsTest(c));
  const ll = listings.filter((b) => !csIsTest(b) && b.status !== "rejected");
  const mergeListings = csMergeGroups(ll, (b) => csKey(b.name));
  const mergeContacts = csMergeGroups(cl, (c) => csKey(c.company || c.name));
  const dropL = new Set(mergeListings.flatMap((m) => m.drop.map((d) => d.id)));
  const dropC = new Set(mergeContacts.flatMap((m) => m.drop.map((d) => d.id)));
  const lk = new Set(), le = new Set(), ck = new Set(), ce = new Set();
  for (const b of ll) if (!dropL.has(b.id)) { lk.add(csKey(b.name)); if (csEmail(b.email)) le.add(csEmail(b.email)); }
  for (const c of cl) if (!dropC.has(c.id)) { ck.add(csKey(c.company || c.name)); if (csEmail(c.email)) ce.add(csEmail(c.email)); }
  const addListings = cl.filter((c) => !dropC.has(c.id) && !lk.has(csKey(c.company || c.name)) && !(csEmail(c.email) && le.has(csEmail(c.email))));
  const addContacts = ll.filter((b) => !dropL.has(b.id) && !ck.has(csKey(b.name)) && !(csEmail(b.email) && ce.has(csEmail(b.email))));
  return { addListings, addContacts, mergeListings, mergeContacts };
}
const CS_NOW = () => new Date().toISOString().replace("T", " ").replace(/Z$/, "Z");
const CS_ID = () => Array.from(crypto.getRandomValues(new Uint8Array(8))).map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 15);
export async function runSync(env, apply) {
  const db = env.DB;
  const contacts = (await db.prepare("SELECT * FROM crm_contacts").all()).results;
  const listings = (await db.prepare("SELECT * FROM businesses WHERE demo = 0 OR demo IS NULL").all()).results;
  const plan = planSync(contacts, listings);
  const rep = { addListings: plan.addListings.map((c) => c.company || c.name), addContacts: plan.addContacts.map((b) => b.name), mergeListings: plan.mergeListings.map((m) => m.keep.name + " x" + m.drop.length), mergeContacts: plan.mergeContacts.map((m) => (m.keep.company || m.keep.name) + " x" + m.drop.length), applied: !!apply };
  if (!apply) return rep;
  if (!(plan.addListings.length + plan.addContacts.length + plan.mergeListings.length + plan.mergeContacts.length)) return rep;
  await db.prepare("CREATE TABLE IF NOT EXISTS _sync_log (id TEXT PRIMARY KEY, at TEXT, action TEXT, tbl TEXT, row TEXT)").run();
  const log = (action, tbl, row) => db.prepare("INSERT INTO _sync_log (id,at,action,tbl,row) VALUES (?,?,?,?,?)").bind(CS_ID(), CS_NOW(), action, tbl, JSON.stringify(row)).run();
  const fill = async (tbl, keep, drop) => {
    const set = [], args = [];
    for (const k of ["description", "phone", "email", "website", "city", "image", "logo", "tagline", "services", "whatsapp", "notes"]) {
      if (k in keep && !keep[k]) { const v = drop.map((d) => d[k]).find(Boolean); if (v) { set.push(k + "=?"); args.push(v); } }
    }
    if (set.length) await db.prepare("UPDATE " + tbl + " SET " + set.join(",") + " WHERE id=?").bind(...args, keep.id).run();
  };
  for (const m of plan.mergeListings) {
    await fill("businesses", m.keep, m.drop);
    for (const d of m.drop) { await log("merge-delete", "businesses", d); await db.prepare("DELETE FROM businesses WHERE id=?").bind(d.id).run(); }
  }
  for (const m of plan.mergeContacts) {
    await fill("crm_contacts", m.keep, m.drop);
    for (const d of m.drop) { await log("merge-delete", "crm_contacts", d); await db.prepare("DELETE FROM crm_contacts WHERE id=?").bind(d.id).run(); }
  }
  const now = CS_NOW();
  for (const c of plan.addListings) {
    const prov = String(c.province || "").toLowerCase().trim().replace(/\s+/g, "-");
    const id = CS_ID();
    await db.prepare("INSERT INTO businesses (id,name,category,province,city,description,phone,email,website,status,demo,owner_name,newsletter_feature,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,0,?,0,?,?)")
      .bind(id, String(c.company || c.name).slice(0, 120), "professional-business-services", CS_P.indexOf(prov) >= 0 ? prov : "gauteng", c.city || "", "", c.phone || "", c.email || "", /^https?:\/\//i.test(c.website || "") ? c.website : "", "pending", "Auto-added from contact", now, now).run();
    await log("add", "businesses", { id, from: c.id });
  }
  for (const b of plan.addContacts) {
    const id = CS_ID();
    await db.prepare("INSERT INTO crm_contacts (id,name,company,email,phone,website,city,province,lifecycle,source,tags,notes,created,updated,sample) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)")
      .bind(id, b.name, b.name, b.email || "", b.phone || "", b.website || "", b.city || "", b.province || "", "prospect", "listing", "directory", "Auto-added from listing", now, now).run();
    await log("add", "crm_contacts", { id, from: b.id });
  }
  return rep;
}
