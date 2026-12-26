function BbUploadIssue({ notify: s, user: c }) {
  const ok = ["emmarentia299@gmail.com", "wernerbotha199@gmail.com", "christowernerbotha@gmail.com", "bothachristo198@gmail.com"].includes(String((c && c.email) || "").toLowerCase());
  const [busy, setBusy] = d.useState(false);
  if (!ok) return null;
  const pick = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!f || busy) return;
    if (f.size > 9 * 1024 * 1024) { s("That file is over 9 MB. Please use a smaller one."); return; }
    if (!window.confirm("Build this week\u2019s issue from \u201C" + f.name + "\u201D? The current issue is saved first, and the games, jokes and reading stay in place.")) return;
    setBusy(true);
    try {
      const isPdf = /\.pdf$/i.test(f.name) || f.type === "application/pdf";
      let body;
      if (isPdf) {
        const buf = new Uint8Array(await f.arrayBuffer());
        let bin = "";
        for (let i = 0; i < buf.length; i += 32768) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
        body = { filename: f.name, pdf: btoa(bin) };
      } else body = { filename: f.name, html: await f.text() };
      const r = await S.send("/api/bizboost/newsletter/upload", { method: "POST", body, ...pe });
      s("Done. " + r.businesses + " businesses added" + (r.images ? " with " + r.images + " pictures" : "") + (r.games ? ", games refreshed." : ", games kept."));
      setTimeout(() => window.location.reload(), 1600);
    } catch (m) { s(Ce(m)); }
    setBusy(false);
  };
  return e.jsxs("div", { style: { marginTop: 14, padding: 14, borderRadius: 16, background: "rgba(123,63,228,.08)", border: "2px solid #7b3fe4" }, children: [
    e.jsx("b", { style: { display: "block", marginBottom: 4 }, children: "Upload an issue (PDF or HTML)" }),
    e.jsx("p", { style: { margin: "0 0 10px", fontSize: 13.5, color: "#4d6076" }, children: "For Rentia and Christo only. The businesses, pictures and wording are taken from your file and the games, jokes and reading stay as they are. AI reading can take up to a minute." }),
    e.jsxs("label", { className: "crm-chip", style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", minHeight: 56, boxSizing: "border-box", position: "relative", cursor: busy ? "wait" : "pointer", opacity: busy ? .7 : 1, background: "linear-gradient(135deg,#7b3fe4,#25113f)", color: "#fff", border: "none", borderRadius: 14, fontSize: 16, fontWeight: 800, letterSpacing: ".01em", boxShadow: "0 6px 18px rgba(123,63,228,.45)" }, children: [
      e.jsx("input", { type: "file", accept: ".pdf,.html,.htm,application/pdf,text/html", disabled: busy, onChange: pick, style: { position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" } }),
      busy ? "Building from your file\u2026" : "\u2B06 Upload PDF or HTML issue"
    ] })
  ] });
}
