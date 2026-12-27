import { HttpError } from './util.js';
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const SYS = `You write website copy for a small South African business. Use ONLY the facts supplied by the owner. Never invent or imply: addresses, prices, years in business, qualifications, certifications, awards, customer reviews, testimonials, statistics, guarantees, or contact details. If a fact is missing, write general, honest wording or leave the field empty. Plain, friendly South African English, no emojis, no HTML. Reply with JSON only.`;
const SCHEMA = { type: 'object', properties: { tagline: { type: 'string' }, intro: { type: 'string' }, about: { type: 'string' }, whyChoose: { type: 'array', items: { type: 'string' } }, services: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' } }, required: ['title', 'description'] } } }, required: ['tagline', 'intro', 'about', 'whyChoose', 'services'] };
const trim = (s, n) => String(s || '').slice(0, n);
// AI may rewrite ONLY copy fields. Contact details, address, links, colours and images always stay exactly as the member typed them.
export function mergeCopy(content, out) {
  const o = out && typeof out === 'object' ? out : {};
  const b = { ...content.business };
  if (o.tagline) b.tagline = trim(o.tagline, 140);
  if (o.intro) b.intro = trim(o.intro, 500);
  if (o.about) b.about = trim(o.about, 1500);
  if (Array.isArray(o.whyChoose) && o.whyChoose.length) b.whyChoose = o.whyChoose.slice(0, 6).map((x) => trim(x, 160));
  if (Array.isArray(o.services) && b.services.length) {
    const known = new Map(b.services.map((s) => [s.title.toLowerCase(), s]));
    b.services = b.services.map((s) => { const m = (o.services || []).find((x) => x && String(x.title).toLowerCase() === s.title.toLowerCase()); return m && m.description ? { title: s.title, description: trim(m.description, 400) } : s; });
    void known;
  }
  return { ...content, business: b };
}
export async function generateCopy(env, content, instruction) {
  const b = content.business;
  const facts = { name: b.name, category: b.category, description_from_owner: b.about || b.intro, services_listed_by_owner: b.services.map((s) => ({ title: s.title, owner_note: s.description })), service_area: b.area, address_given: !!b.address, has_whatsapp: !!b.whatsapp, hours_given: b.hours.length > 0 };
  const user = 'FACTS (the only source of truth):\n' + JSON.stringify(facts) + (instruction ? '\n\nOWNER REQUEST: ' + trim(instruction, 300) : '') + '\n\nWrite: tagline (max 90 chars), intro (1-2 sentences), about (2 short paragraphs), whyChoose (3-4 short points that follow from the facts only), services (same titles, one friendly sentence each).';
  let r;
  try { r = await env.AI.run(MODEL, { messages: [{ role: 'system', content: SYS }, { role: 'user', content: user }], response_format: { type: 'json_schema', json_schema: SCHEMA }, max_tokens: 1500 }); }
  catch (e) { throw new HttpError(503, 'The AI helper is busy right now. Please try again in a minute.'); }
  let out = r && r.response;
  if (typeof out === 'string') { try { out = JSON.parse(out); } catch { out = null; } }
  if (!out) throw new HttpError(502, 'The AI did not return usable text. Please try again.');
  return mergeCopy(content, out);
}

const IMG_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const KIND = { logo: 'a simple, clean, flat vector-style logo mark on a plain background', hero: 'a wide, bright, professional banner photograph', gallery: 'a clean, professional photograph' };
// Builds a prompt from the member's own business facts. Member text is reduced to plain letters/numbers and capped. Images never contain text or real people's faces.
export function imagePrompt(content, kind, idea) {
  const b = content.business; const clean = (t, n) => String(t || '').replace(/[^\p{L}\p{N} ,.'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const what = clean(idea, 160) || clean(b.services.map((x) => x.title).join(', '), 120) || clean(b.category, 40);
  return (KIND[kind] || KIND.gallery) + ' for a small South African ' + clean(b.category, 40) + ' business' + (what ? ': ' + what : '') + '. No text, no letters, no words, no watermarks, no people\'s faces.';
}
export async function generateImage(env, content, kind, idea) {
  let r;
  try { r = await env.AI.run(IMG_MODEL, { prompt: imagePrompt(content, kind, idea), steps: 4 }); }
  catch (e) { throw new HttpError(503, 'The AI picture helper is busy right now. Please try again in a minute.'); }
  const b64 = r && r.image; if (typeof b64 !== 'string' || !b64) throw new HttpError(502, 'The AI did not return a picture. Please try again.');
  const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  if (u.byteLength > 1572864) throw new HttpError(502, 'The AI picture was too large. Please try again.');
  return u;
}
