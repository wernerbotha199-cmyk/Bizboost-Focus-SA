// Renders a validated content object into a standalone HTML page. Every value is escaped; no member HTML/JS ever reaches output.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LABELS = {
  food: { services: 'Our menu & services', why: 'Why people love us', cta: 'Order or enquire' },
  trades: { services: 'What we do', why: 'Why hire us', cta: 'Request a quote' },
  beauty: { services: 'Treatments & services', why: 'Why choose us', cta: 'Book an appointment' },
  professional: { services: 'Our services', why: 'Why work with us', cta: 'Get in touch' },
  retail: { services: 'What we offer', why: 'Why shop with us', cta: 'Ask about products' },
  health: { services: 'Our services', why: 'Why choose us', cta: 'Make an appointment' },
  education: { services: 'What we teach', why: 'Why learn with us', cta: 'Enquire about classes' },
  other: { services: 'Products & services', why: 'Why choose us', cta: 'Contact us' },
};
const SOC = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', youtube: 'YouTube', x: 'X' };
export const SITE_CSP = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; script-src 'none'";
export function renderSite(c, opts = {}) {
  const b = c.business, br = c.brand, L = LABELS[b.category] || LABELS.other;
  const img = (id) => (opts.imgSrc ? opts.imgSrc(id) : '/_bb/img/' + id);
  const wa = b.whatsapp ? 'https://wa.me/' + b.whatsapp : '';
  const contactRows = [
    b.phone && `<li><strong>Phone</strong> <a href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}">${esc(b.phone)}</a></li>`,
    b.email && `<li><strong>Email</strong> <a href="mailto:${esc(b.email)}">${esc(b.email)}</a></li>`,
    (b.address || b.area) && `<li><strong>Where</strong> ${esc([b.address, b.area].filter(Boolean).join(', '))}</li>`,
  ].filter(Boolean).join('');
  const hours = b.hours.length ? `<h3>Opening hours</h3><ul class="hours">${b.hours.map((h) => `<li><span>${esc(h.day)}</span><span>${esc(h.time)}</span></li>`).join('')}</ul>` : '';
  const social = Object.keys(b.social).length ? `<p class="social">${Object.entries(b.social).map(([k, u]) => `<a rel="noopener nofollow" target="_blank" href="${esc(u)}">${SOC[k]}</a>`).join('')}</p>` : '';
  const desc = esc((b.tagline || b.intro || b.about).slice(0, 160));
  const css = `:root{--p:${br.primary};--a:${br.accent}}*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2937;background:#fff}a{color:var(--p)}header{background:var(--p);color:#fff;padding:12px 20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}header img{height:44px;width:auto;border-radius:6px;background:#fff}header h1{font-size:1.2rem;margin:0;flex:1}.btn{display:inline-block;background:var(--a);color:#fff!important;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600;border:0;font-size:1rem;cursor:pointer}.hero{padding:48px 20px;text-align:center;background:linear-gradient(135deg,var(--p),var(--a));color:#fff}.hero.img{background-size:cover;background-position:center}.hero h2{font-size:clamp(1.8rem,6vw,3rem);margin:0 0 8px}.hero p{max-width:640px;margin:8px auto 20px}main{max-width:960px;margin:0 auto;padding:0 20px}section{padding:32px 0;border-bottom:1px solid #eee}h2.s{color:var(--p)}.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}.card{border:1px solid #e5e7eb;border-radius:12px;padding:16px}.card h3{margin:0 0 6px;color:var(--p)}.gal{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}.gal img{width:100%;border-radius:10px}ul.c{list-style:none;padding:0}ul.c li{margin:6px 0}.hours{list-style:none;padding:0;max-width:320px}.hours li{display:flex;justify-content:space-between;border-bottom:1px dotted #ccc}.social a{margin-right:14px}form label{display:block;margin:10px 0 4px;font-weight:600}form input,form textarea{width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}.consent{font-size:.85rem;color:#4b5563}footer{text-align:center;color:#6b7280;font-size:.85rem;padding:24px 12px}`;
  const sec = [];
  if (!c.hide.about && b.about) sec.push(`<section id="about"><h2 class="s">About ${esc(b.name)}</h2><p>${esc(b.about).replace(/\n+/g, '</p><p>')}</p></section>`);
  if (b.services.length) sec.push(`<section id="services"><h2 class="s">${esc(L.services)}</h2><div class="grid">${b.services.map((s) => `<div class="card"><h3>${esc(s.title)}</h3>${s.description ? `<p>${esc(s.description)}</p>` : ''}</div>`).join('')}</div></section>`);
  if (!c.hide.why && b.whyChoose.length) sec.push(`<section id="why"><h2 class="s">${esc(L.why)}</h2><ul>${b.whyChoose.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>`);
  if (br.gallery.length) sec.push(`<section id="gallery"><div class="gal">${br.gallery.map((g) => `<img loading="lazy" alt="${esc(b.name)}" src="${img(g)}">`).join('')}</div></section>`);
  sec.push(`<section id="contact"><h2 class="s">Contact ${esc(b.name)}</h2>${contactRows ? `<ul class="c">${contactRows}</ul>` : ''}${wa ? `<p><a class="btn" rel="noopener" href="${esc(wa)}">Chat on WhatsApp</a></p>` : ''}${hours}${social}</section>`);
  if (!c.hide.enquiry && !opts.preview) sec.push(`<section id="enquiry"><h2 class="s">${esc(L.cta)}</h2><form method="post" action="/_bb/enquiry"><label for="n">Your name</label><input id="n" name="name" required maxlength="80"><label for="c">Phone or email</label><input id="c" name="contact" required maxlength="120"><label for="m">Message</label><textarea id="m" name="message" rows="4" required maxlength="1000"></textarea><p class="consent"><label style="font-weight:400"><input type="checkbox" name="consent" value="1" required style="width:auto"> I agree that ${esc(b.name)} and BizBoost may store these details to reply to my enquiry (POPIA).</label></p><input type="text" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"><button class="btn" type="submit">Send enquiry</button></form></section>`);
  const heroCls = br.hero ? ' img' : '';
  const heroAttr = br.hero ? ` style="background-image:linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url(${esc(img(br.hero))})"` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(b.name)}</title><meta name="description" content="${desc}"><meta name="robots" content="${opts.preview ? 'noindex' : 'index,follow'}"><style>${css}</style></head><body><header>${br.logo ? `<img src="${img(br.logo)}" alt="${esc(b.name)} logo">` : ''}<h1>${esc(b.name)}</h1>${wa ? `<a class="btn" href="${esc(wa)}" rel="noopener">WhatsApp</a>` : ''}</header><div class="hero${heroCls}"${heroAttr}><h2>${esc(b.tagline || b.name)}</h2>${b.intro ? `<p>${esc(b.intro)}</p>` : ''}${wa ? `<a class="btn" style="background:#fff;color:var(--p)!important" href="${esc(wa)}" rel="noopener">${esc(L.cta)}</a>` : ''}</div><main>${sec.join('')}</main><footer>Website powered by <a href="https://bizboost-sa.online" rel="noopener">BizBoost Focus</a> &middot; Advertise &bull; Connect &bull; Grow</footer></body></html>`;
}
export const UNAVAILABLE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page unavailable</title></head><body style="font-family:system-ui;text-align:center;padding:15vh 20px"><h1>This page is not available</h1><p>Visit <a href="https://bizboost-sa.online">BizBoost Focus</a> to find South African businesses.</p></body></html>`;
