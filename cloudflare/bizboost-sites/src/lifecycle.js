import { addDays, now, setting, logEvent, HttpError } from './util.js';
// Membership states: active | cancellation_pending | deactivation_scheduled | deactivated | reinstated
export const EDITABLE = new Set(['active', 'reinstated', 'cancellation_pending', 'deactivation_scheduled']);
export async function getAccess(env, memberId) { return env.DB.prepare('SELECT * FROM bbs_access WHERE member_id=?').bind(memberId).first(); }
export function canUseBuilder(a) { return !!a && a.status === 'active' && EDITABLE.has(a.membership_state); }
export async function activate(env, memberId, actor, { paidUntil } = {}) {
  const t = now(); const months = +(await setting(env, 'commitment_months', '12'));
  const end = new Date(t); end.setUTCMonth(end.getUTCMonth() + months);
  await env.DB.prepare(`INSERT INTO bbs_access (member_id,status,membership_state,commitment_start,commitment_end,paid_until,created,updated) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(member_id) DO UPDATE SET status='active', paid_until=COALESCE(excluded.paid_until,bbs_access.paid_until), updated=excluded.updated`).bind(memberId, 'active', 'active', t, end.toISOString(), paidUntil || null, t, t).run();
  await logEvent(env, actor, memberId, 'access.activate');
}
export async function suspend(env, memberId, actor) {
  await env.DB.prepare("UPDATE bbs_access SET status='suspended', updated=? WHERE member_id=?").bind(now(), memberId).run();
  await env.DB.prepare("UPDATE bbs_sites SET status='suspended', updated=? WHERE member_id=? AND status='published'").bind(now(), memberId).run();
  await logEvent(env, actor, memberId, 'access.suspend');
}
export async function resume(env, memberId, actor) {
  const a = await getAccess(env, memberId); if (!a) throw new HttpError(404, 'No access record.');
  if (!EDITABLE.has(a.membership_state)) throw new HttpError(409, 'This membership is deactivated. Reinstate it first.');
  await env.DB.prepare("UPDATE bbs_access SET status='active', updated=? WHERE member_id=?").bind(now(), memberId).run();
  await env.DB.prepare("UPDATE bbs_sites SET status='published', updated=? WHERE member_id=? AND status='suspended' AND published_html IS NOT NULL").bind(now(), memberId).run();
  await logEvent(env, actor, memberId, 'access.resume');
}
export async function recordCancellation(env, memberId, actor) {
  const a = await getAccess(env, memberId); if (!a) throw new HttpError(404, 'No website access for this member.');
  if (a.membership_state === 'cancellation_pending' || a.membership_state === 'deactivation_scheduled') return a;
  if (a.membership_state === 'deactivated') throw new HttpError(409, 'Already deactivated.');
  const t = now(); const days = Math.min(30, Math.max(0, +(await setting(env, 'deactivate_days', '14'))));
  await env.DB.prepare("UPDATE bbs_access SET membership_state='cancellation_pending', cancelled_at=?, deactivate_at=?, updated=? WHERE member_id=?").bind(t, addDays(t, days), t, memberId).run();
  await logEvent(env, actor, memberId, 'membership.cancel', 'deactivate_at=' + addDays(t, days));
  return getAccess(env, memberId);
}
export async function deactivateNow(env, memberId, actor) {
  const t = now();
  await env.DB.prepare("UPDATE bbs_access SET membership_state='deactivated', deactivated_at=?, updated=? WHERE member_id=?").bind(t, t, memberId).run();
  await env.DB.prepare("UPDATE bbs_sites SET status='deactivated', updated=? WHERE member_id=?").bind(t, memberId).run();
  await logEvent(env, actor, memberId, 'site.deactivate');
}
export async function reinstate(env, memberId, actor) {
  const a = await getAccess(env, memberId); if (!a) throw new HttpError(404, 'No access record.');
  const t = now();
  await env.DB.prepare("UPDATE bbs_access SET membership_state='reinstated', status='active', cancelled_at=NULL, deactivate_at=NULL, deactivated_at=NULL, reinstated_at=?, updated=? WHERE member_id=?").bind(t, t, memberId).run();
  await env.DB.prepare("UPDATE bbs_sites SET status=CASE WHEN published_html IS NOT NULL THEN 'published' ELSE 'draft' END, updated=? WHERE member_id=? AND status IN ('deactivated','suspended')").bind(t, memberId).run();
  await logEvent(env, actor, memberId, 'membership.reinstate');
}
// Daily cron. Guarantees: a cancelled member's site is deactivated no later than deactivate_at (<= cancelled_at + 30 days).
export async function runLifecycle(env, at = now()) {
  const res = { scheduled: 0, deactivated: 0, purged: 0 };
  const pend = (await env.DB.prepare("SELECT member_id FROM bbs_access WHERE membership_state='cancellation_pending'").all()).results;
  for (const r of pend) { await env.DB.prepare("UPDATE bbs_access SET membership_state='deactivation_scheduled', updated=? WHERE member_id=?").bind(at, r.member_id).run(); await logEvent(env, 'cron', r.member_id, 'membership.scheduled'); res.scheduled++; }
  const due = (await env.DB.prepare("SELECT member_id FROM bbs_access WHERE membership_state='deactivation_scheduled' AND deactivate_at <= ?").bind(at).all()).results;
  for (const r of due) { await deactivateNow(env, r.member_id, 'cron'); res.deactivated++; }
  const ret = +(await setting(env, 'retention_days', '365'));
  if (ret > 0) {
    const old = (await env.DB.prepare("SELECT member_id FROM bbs_access WHERE membership_state='deactivated' AND deactivated_at <= ?").bind(addDays(at, -ret)).all()).results;
    for (const r of old) {
      const s = await env.DB.prepare('SELECT id,draft_json FROM bbs_sites WHERE member_id=?').bind(r.member_id).first();
      if (s && s.draft_json !== '{}') {
        await env.DB.prepare('DELETE FROM bbs_assets WHERE site_id=?').bind(s.id).run();
        await env.DB.prepare('DELETE FROM bbs_versions WHERE site_id=?').bind(s.id).run();
        await env.DB.prepare('DELETE FROM bbs_enquiries WHERE site_id=?').bind(s.id).run();
        await env.DB.prepare("UPDATE bbs_sites SET draft_json='{}', published_json=NULL, published_html=NULL, updated=? WHERE id=?").bind(at, s.id).run();
        await logEvent(env, 'cron', r.member_id, 'site.purged', 'retention ' + ret + 'd'); res.purged++;
      }
    }
  }
  return res;
}
