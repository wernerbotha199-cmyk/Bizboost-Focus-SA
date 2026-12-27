# Website builder: DRAFT legal wording

> **DRAFT. NOT LEGAL ADVICE. NOT PUBLISHED ANYWHERE.**
> Written by an AI assistant as a starting point for a South African attorney. It must be reviewed and
> approved by a qualified person before it is shown to members or visitors, and before the January campaign.
> Nothing in this file is wired into the live site. `[Square brackets]` need a decision or a fact from BizBoost.

## Questions for the attorney (decide these first)

1. **Minimum term and cancellation.** The offer is R300 per month with a 12-month minimum. The Consumer
   Protection Act (fixed-term agreements, section 14) may let a consumer cancel early on notice, with a
   reasonable penalty. Does it apply to our members (businesses, possibly small juristic persons), and what
   may we charge on early cancellation?
2. **Who is the "responsible party" under POPIA** for enquiries sent through a member's site: the member (our
   view) with BizBoost Focus (Pty) Ltd as "operator"? Do we need an operator agreement with each member?
3. **Cross-border processing.** Pages and data sit on Cloudflare; AI text and pictures use Cloudflare Workers AI.
   Is our wording on this enough (POPIA section 72)?
4. **Information Officer.** Who is registered and named for BizBoost Focus (Pty) Ltd?
5. Content responsibility, take-down procedure and the CPA/ECTA "cooling off" position for online sign-up.
6. Do AI-generated pictures need a disclosure on the published site itself?

## 1. Enquiry form notice (shown next to the consent tick box)

Short version (replaces the current line "I agree that [business] and BizBoost may store these details to
reply to my enquiry (POPIA)"):

> I agree that **[Business name]** may use my name, contact details and message to reply to my enquiry.
> BizBoost Focus (Pty) Ltd stores them on its behalf. See the privacy notice below.

## 2. Privacy notice for member websites (link in the page footer)

**Who is responsible for your information.** This website belongs to **[Business name]** (the "business").
When you send an enquiry, the business decides why your information is used. BizBoost Focus (Pty) Ltd,
[registration number], ([address]) provides the website platform and stores the information on the
business's behalf.

**What we collect.** The name, phone number or email address and message you type into the enquiry form, the
time you sent it, and the fact that you agreed to this notice. We do not collect anything else through the form.

**Why.** Only to let the business reply to your enquiry. We do not sell your information and we do not use it for
marketing unless you separately agree.

**Who sees it.** The business, and BizBoost staff who maintain the platform. The platform runs on Cloudflare,
which may process data outside South Africa. [Attorney to confirm wording on cross-border transfer.]

**How long.** Enquiries are kept for [12 months] and then deleted. [Confirm period; current system keeps them
until the member's content is purged, which is 365 days after deactivation.]

**Your rights.** You may ask the business to see, correct or delete your information, or withdraw your consent,
by contacting it at **[business contact]**, or BizBoost at **[privacy email]**. You may complain to the
Information Regulator of South Africa (inforegulator.org.za).

## 3. Member terms: website builder (draft clauses)

**3.1 The service.** BizBoost Focus (Pty) Ltd provides each approved member with one basic one-page website at
`[name].bizboost-sa.online`, hosted on Cloudflare, with an online builder and optional AI writing and picture help.
The service is only active once BizBoost confirms payment and switches it on for your account.

**3.2 Price and term.** R300 per month [incl./excl. VAT], for a minimum of 12 months from activation.
[Payment method and due date.] [Early cancellation fee, if any: attorney to confirm (see question 1).]

**3.3 Your content.** You are responsible for everything on your site, including AI-generated text and pictures.
You must check them before publishing. AI pictures are illustrations and must not be presented as photographs of
real premises, products, people or work you did not do. You must not publish unlawful, misleading, infringing or
offensive content. You may not add your own scripts or code. BizBoost may take a site offline if these rules are
broken.

**3.4 Cancellation.** You may cancel at any time by telling BizBoost in writing [how]. After a cancellation request
your website stays available until the date BizBoost sets, which will be **no later than 30 calendar days** after
the request (currently 14 days). After that date your website is switched off and you can no longer edit or publish.

**3.5 Your data after cancellation.** We keep your website content and enquiries for [365] days after
deactivation so that you can come back, and then delete the content. A short activity log (who did what and when)
is kept for security and accounting. You can ask for your data earlier by contacting [privacy email].

**3.6 Coming back.** If you rejoin within that period, BizBoost can switch your site back on with your content
intact, subject to payment.

**3.7 Suspension.** BizBoost may suspend a site for non-payment, misuse or a legal complaint. A suspended site
is offline until the issue is resolved.

**3.8 Availability.** The service is provided "as is"; we aim for high availability but do not guarantee
uninterrupted service. [Liability limits: attorney.]

## 4. What the system does today (for the attorney's reference)

- Nothing is public until the member presses Publish. Access is switched on per member by an admin only.
- Cancellation request sets a deactivation date no later than 30 calendar days out (setting `deactivate_days`,
  default 14, capped at 30). A daily job deactivates sites on that date. Content is deleted after `retention_days`
  (default 365); the event log is kept.
- Enquiry form requires a consent tick box, has a spam trap and a limit of 20 per hour per site.
- Members cannot add HTML or scripts. Pictures are limited to PNG, JPG or WebP.
