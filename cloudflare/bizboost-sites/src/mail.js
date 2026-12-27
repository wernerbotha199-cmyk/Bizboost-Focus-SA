import { logEvent } from './util.js';
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const line = (s, n) => String(s || '').replace(/[\r\n]+/g, ' ').slice(0, n);
// Emails the member when someone uses the enquiry form on their site. Needs the secret RESEND_API_KEY on THIS Worker
// (and MAIL_FROM, set as a plain variable). Without the key nothing is sent; enquiries are still stored and shown in the builder.
export async function notifyEnquiry(env, site, enq, fetchFn = fetch) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return 'disabled';
  let to = '';
  try { const b = JSON.parse(site.published_json || '{}').business || {}; to = b.email || ''; } catch { /* ignore */ }
  if (!EMAIL.test(to)) { const m = await env.DB.prepare('SELECT email FROM members WHERE id=?').bind(site.member_id).first(); to = (m && m.email) || ''; }
  if (!EMAIL.test(to)) { await logEvent(env, 'system', site.member_id, 'enquiry.email', 'no-recipient'); return 'no-recipient'; }
  const from = env.MAIL_FROM;
  const text = 'You have a new enquiry from your BizBoost website (' + site.slug + '.' + (env.BASE_DOMAIN || 'bizboost-sa.online') + ').\n\nName: ' + line(enq.name, 80) + '\nContact: ' + line(enq.contact, 120) + '\n\nMessage:\n' + String(enq.message || '').slice(0, 1000) + '\n\nThe person agreed that you may store their details to reply to this enquiry (POPIA). Please reply to them directly and keep their details private.\nYou can also see every enquiry in your website builder: https://bizboost-sa.online/builder';
  const body = { from, to: [to], subject: 'New website enquiry from ' + line(enq.name, 60), text };
  if (EMAIL.test(String(enq.contact || '').trim())) body.reply_to = String(enq.contact).trim();
  try {
    const r = await fetchFn('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    await logEvent(env, 'system', site.member_id, 'enquiry.email', r.ok ? 'sent' : 'failed:' + r.status);
    return r.ok ? 'sent' : 'failed';
  } catch (e) { await logEvent(env, 'system', site.member_id, 'enquiry.email', 'failed:error'); return 'failed'; }
}
