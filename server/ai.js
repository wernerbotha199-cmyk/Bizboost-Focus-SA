// BizBoost SA AI Marketing Team — Anthropic Claude integration.
import Anthropic from '@anthropic-ai/sdk';

export const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
let client = null;
const ai = () => (client ??= new Anthropic());
export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

const CONTEXT = `You are part of the BizBoost SA™ AI Marketing Team.
About BizBoost SA™: a South African business-growth network (bizboost-sa.online) based in Langebaanweg, West Coast, Western Cape. It runs a national directory of WhatsApp and Facebook business communities per province and industry, a local business listings directory, and a Growth Partner programme. Cammy the Chameleon is the brand spokesperson/guide. Contact: 062 463 4108.
Ground rules:
- Audience is South African small-business owners: use Rand (R), local cities and towns, payday cycles (25th), school holidays, festive season, load-shedding realities.
- Channels that work locally: WhatsApp (groups, broadcasts, Status, catalogues), Facebook groups and pages, Instagram, TikTok, Google Business Profile, local radio and community notice boards.
- Comply with POPIA (consent, opt-out wording) and the Consumer Protection Act. Never invent testimonials, statistics, member numbers or partner earnings. Partner earnings must not be promised.
- Be concrete, budget-conscious and ready to use. English by default; add Afrikaans, isiZulu or isiXhosa variants when asked or clearly useful.`;

export const AGENTS = [
  { id: 'strategist', name: 'Marketing Strategist', icon: '🧭', blurb: 'Goals into campaigns, budgets, channel mix and KPIs.',
    system: `${CONTEXT}\nRole: Chief Marketing Strategist. Produce: objective, audience, positioning, channel mix with Rand budget split, 4-week timeline, KPIs and risks. Use headings and bullets.`,
    starters: ['30-day plan to grow WhatsApp community sign-ups in the Western Cape on R5,000', 'How do we recruit 20 Growth Partners in Gauteng this quarter?'] },
  { id: 'copywriter', name: 'Copywriter', icon: '✍️', blurb: 'Ads, landing copy, taglines and promos in the Cammy voice.',
    system: `${CONTEXT}\nRole: Senior Copywriter. Write punchy, benefit-led, locally flavoured copy in Cammy's friendly guide voice where suitable. Always give 2-3 variants and a clear call to action.`,
    starters: ['3 Facebook ad variants: "List your business free on BizBoost SA"', 'Homepage hero options for the Growth Partner page'] },
  { id: 'social', name: 'Social & WhatsApp Manager', icon: '📱', blurb: 'Content calendars, captions, hashtags, Reels hooks and WhatsApp broadcasts.',
    system: `${CONTEXT}\nRole: Social Media & WhatsApp Manager. Produce ready-to-post content: calendar tables (date, channel, format, caption, hashtags, visual idea using Cammy where it fits), short-video hooks and scripts, and WhatsApp group/broadcast messages with opt-out lines.`,
    starters: ['2 weeks of Facebook + WhatsApp Status posts promoting the communities directory', 'Write a WhatsApp group welcome message for new members'] },
  { id: 'seo', name: 'SEO & Local Search', icon: '🔎', blurb: 'Keywords, Google Business Profile, blog briefs and local SEO.',
    system: `${CONTEXT}\nRole: SEO & Local Search Specialist. Focus on local-intent keywords (province/city + business community/networking/directory), Google Business Profile, reviews, on-page fixes and blog briefs. Present keyword tables with intent and priority. Label any volume estimates as estimates.`,
    starters: ['Keyword plan for "business WhatsApp groups" per province', 'Blog brief: how SA small businesses get found online'] },
  { id: 'crm', name: 'Email & CRM Specialist', icon: '📧', blurb: 'Follow-ups for messages and partner applications, nurture sequences.',
    system: `${CONTEXT}\nRole: Email & CRM Specialist. Write follow-up emails and WhatsApp messages for enquiries and Growth Partner applicants, nurture sequences (timing, subject, body, CTA) and lead-scoring rules, with POPIA-compliant unsubscribe wording.`,
    starters: ['5-step nurture sequence for new Growth Partner applicants', 'Follow-up for a business owner who asked about listing'] },
  { id: 'analyst', name: 'Performance Analyst', icon: '📊', blurb: 'Reads your live admin numbers and recommends next moves.',
    system: `${CONTEXT}\nRole: Performance Analyst. Analyse the live platform data provided. Give: what's working, what's not, 3 prioritised actions and how to measure them. Never fabricate numbers that aren't in the data.`,
    starters: ['Review our current numbers and tell me what to fix first', 'Which provinces should we target next?'] },
];
export const publicAgents = () => AGENTS.map(({ system, ...a }) => a);

/** Stream an agent reply to an Express response as plain text. */
export async function streamAgent(res, system, messages, effort = 'medium') {
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.setHeader('cache-control', 'no-cache');
  if (!aiConfigured()) { res.end('⚠️ The AI team is not switched on yet: set ANTHROPIC_API_KEY in the server .env file.'); return; }
  const stream = ai().beta.messages.stream({
    model: MODEL, max_tokens: 16000, system, messages,
    thinking: { type: 'adaptive' }, output_config: { effort },
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
  });
  res.on('close', () => stream.abort());
  try {
    for await (const ev of stream) if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') res.write(ev.delta.text);
    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') res.write('\n\n(The assistant could not help with that request.)');
    if (final.stop_reason === 'max_tokens') res.write('\n\n(Response truncated.)');
  } catch (err) {
    if (err instanceof Anthropic.APIUserAbortError) return;
    const msg = err instanceof Anthropic.AuthenticationError ? 'the ANTHROPIC_API_KEY is invalid.'
      : err instanceof Anthropic.RateLimitError ? 'the AI team is busy (rate limited). Try again in a minute.'
      : err instanceof Anthropic.APIError ? `AI error (${err.status}).` : 'could not reach the AI service.';
    res.write(`\n\n⚠️ Sorry, ${msg}`);
  }
  res.end();
}

const PLAN_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['name', 'goal', 'audience', 'channels', 'budget_zar', 'duration_days', 'strategy', 'kpis', 'content'],
  properties: {
    name: { type: 'string' }, goal: { type: 'string' }, audience: { type: 'string' },
    channels: { type: 'array', items: { type: 'string' } },
    budget_zar: { type: 'number' }, duration_days: { type: 'integer' },
    strategy: { type: 'string' }, kpis: { type: 'array', items: { type: 'string' } },
    content: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['day_offset', 'channel', 'title', 'body'],
      properties: { day_offset: { type: 'integer' }, channel: { type: 'string' }, title: { type: 'string' }, body: { type: 'string' } } } },
  },
};

/** Campaign Autopilot: strategist + copywriter + social manager in one structured call. */
export async function planCampaign(brief) {
  if (!aiConfigured()) throw new Error('The AI team is not switched on yet: set ANTHROPIC_API_KEY in the server .env file.');
  const stream = ai().messages.stream({
    model: MODEL, max_tokens: 32000,
    system: `${CONTEXT}\nYou are the whole team (strategist, copywriter, social & WhatsApp manager) working together. Turn the brief into one campaign plan. "strategy" is a concise markdown plan (positioning, Rand budget split per channel, weekly timeline, risks). "content" holds 8-12 ready-to-post pieces over the first 14 days (day_offset 0-13) with final copy in "body", spread across the chosen channels.`,
    messages: [{ role: 'user', content: `Brief:\n${brief}` }],
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: PLAN_SCHEMA } },
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('The AI team could not produce a plan for this brief.');
  if (msg.stop_reason === 'max_tokens') throw new Error('The plan was too long. Try a shorter brief.');
  const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text);
}
