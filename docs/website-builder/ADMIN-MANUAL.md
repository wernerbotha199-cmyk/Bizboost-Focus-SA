# BizBoost Website Builder: administrator manual

Builder: https://bizboost-sa.online/builder (sign in with your BizBoost admin login; only members with role `admin` see **Administration**).

## Give a member access
Administration, find the member, **Activate**. Optionally enter "paid until" (payment is verified by you for now). This records the 12-month commitment start and end. Without Activate a member sees "access not activated".

## Controls
| Button | Effect |
|---|---|
| Activate | Starts access, commitment start/end recorded |
| Suspend | Blocks editing and takes the published site offline |
| Resume | Restores access and the site |
| Record cancel | Starts cancellation: state `cancellation_pending`, switch-off date set (default 14 days, never more than 30) |
| Deactivate now | Site offline immediately, editing and publishing blocked, data kept |
| Reinstate | Membership `reinstated`; site returns online |

States: active, cancellation pending, deactivation scheduled, deactivated, reinstated. The daily check (01:17 UTC) moves pending to scheduled and deactivates sites on or before their date. **Run deactivation check now** triggers it manually. After the retention period (default 365 days) a deactivated member's content is erased; the audit log is kept.

Settings live in table `bbs_settings`: `deactivate_days` (max 30 enforced), `retention_days`, `ai_daily_limit`, `commitment_months`.

## Monitoring
The Administration page shows sites, published count, AI calls today and enquiries. Full audit trail: table `bbs_events`.

## Reserved addresses
www, admin, api, mail, studio, builder, and other system names cannot be claimed.
