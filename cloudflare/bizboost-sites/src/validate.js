import { HttpError } from './util.js';
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const hex = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v).toLowerCase() : d);
export function normPhone(v) {
  let d = String(v || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);
  if (/^0\d{9}$/.test(d)) d = '27' + d.slice(1);
  return /^\d{9,15}$/.test(d) ? d : '';
}
export function cleanUrl(v, hosts) {
  const s = str(v, 300); if (!s) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s)) return '';
  let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return ''; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
  if (hosts && !hosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h))) return '';
  return u.toString();
}
const SOCIAL = { facebook: ['facebook.com', 'fb.com'], instagram: ['instagram.com'], tiktok: ['tiktok.com'], linkedin: ['linkedin.com'], youtube: ['youtube.com', 'youtu.be'], x: ['x.com', 'twitter.com'] };
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
export const CATEGORIES = ['food', 'trades', 'beauty', 'professional', 'retail', 'health', 'education', 'other'];
// Takes untrusted member input and returns the ONLY shape the renderer accepts. No HTML is ever kept.
export function cleanContent(input) {
  const i = input && typeof input === 'object' ? input : {};
  const b = i.business || {}, br = i.brand || {};
  const services = (Array.isArray(b.services) ? b.services : []).slice(0, 12).map((s) => ({ title: str(s && s.title, 80), description: str(s && s.description, 400) })).filter((s) => s.title);
  const social = {};
  for (const [k, hosts] of Object.entries(SOCIAL)) { const u = cleanUrl(b.social && b.social[k], hosts); if (u) social[k] = u; }
  const email = str(b.email, 120);
  return {
    business: {
      name: str(b.name, 80), category: CATEGORIES.includes(b.category) ? b.category : 'other', tagline: str(b.tagline, 140),
      intro: str(b.intro, 500), about: str(b.about, 1500), services,
      whyChoose: (Array.isArray(b.whyChoose) ? b.whyChoose : []).slice(0, 6).map((x) => str(x, 160)).filter(Boolean),
      address: str(b.address, 200), area: str(b.area, 200), phone: str(b.phone, 30), whatsapp: normPhone(b.whatsapp),
      email: EMAIL.test(email) ? email : '', hours: (Array.isArray(b.hours) ? b.hours : []).slice(0, 8).map((h) => ({ day: str(h && h.day, 30), time: str(h && h.time, 40) })).filter((h) => h.day),
      social, website: cleanUrl(b.website),
    },
    brand: { primary: hex(br.primary, '#1d4ed8'), accent: hex(br.accent, '#16a34a'), logo: /^[a-f0-9]{24}$/.test(br.logo || '') ? br.logo : '', hero: /^[a-f0-9]{24}$/.test(br.hero || '') ? br.hero : '', gallery: (Array.isArray(br.gallery) ? br.gallery : []).filter((x) => /^[a-f0-9]{24}$/.test(x)).slice(0, 6) },
    hide: { about: !!(i.hide && i.hide.about), why: !!(i.hide && i.hide.why), enquiry: !!(i.hide && i.hide.enquiry) },
  };
}
export function requirePublishable(c) {
  const b = c.business;
  if (!b.name) throw new HttpError(400, 'Add your business name before publishing.');
  if (!b.intro && !b.about) throw new HttpError(400, 'Add a short introduction before publishing.');
  if (!b.whatsapp && !b.phone && !b.email) throw new HttpError(400, 'Add at least one way to contact you (phone, WhatsApp or email).');
}
// Image sniffing: only real PNG/JPEG/WebP bytes are stored, regardless of what the browser claims.
export function sniffImage(bytes) {
  const u = new Uint8Array(bytes);
  if (u.length > 12 && u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4e && u[3] === 0x47) return 'image/png';
  if (u.length > 3 && u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return 'image/jpeg';
  if (u.length > 12 && String.fromCharCode(...u.slice(0, 4)) === 'RIFF' && String.fromCharCode(...u.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}
export const MAX_IMAGE = 1.5 * 1024 * 1024;
