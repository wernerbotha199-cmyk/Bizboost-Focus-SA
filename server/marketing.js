// BizBoost SA Marketing Engine routes (admin only). Mounted from routes.js.
import { Router } from 'express';
import { z } from 'zod';
import { db } from './db.js';
import { AGENTS, publicAgents, streamAgent, planCampaign, aiConfigured, MODEL } from './ai.js';

db.exec(`
CREATE TABLE IF NOT EXISTS campaigns (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, goal TEXT NOT NULL DEFAULT '', audience TEXT NOT NULL DEFAULT '',
 channels TEXT NOT NULL DEFAULT '[]', budget_zar REAL NOT NULL DEFAULT 0, start_date TEXT, end_date TEXT,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','paused','completed')), strategy TEXT NOT NULL DEFAULT '',
 kpis TEXT NOT NULL DEFAULT '[]', brief TEXT NOT NULL DEFAULT '', ai_generated INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS content_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT, campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
 publish_date TEXT NOT NULL, channel TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'idea' CHECK(status IN ('idea','drafted','approved','scheduled','published')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_content_date ON content_items(publish_date);
`);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const day = (start, n) => { const d = new Date(start + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const n = sql => db.prepare(sql).get().n;

export default function marketingRoutes(auth, admin, wrap) {
  const r = Router();
  const guard = [auth, admin];

  r.get('/admin/ai/agents', ...guard, (req, res) => res.json({ agents: publicAgents(), configured: aiConfigured(), model: MODEL }));

  r.post('/admin/ai/chat', ...guard, wrap(async (req, res) => {
    const p = z.object({ agentId: z.string(), messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(12000) })).min(1).max(40) }).parse(req.body);
    const agent = AGENTS.find(a => a.id === p.agentId);
    if (!agent) return res.status(404).json({ error: 'Unknown agent.' });
    let system = agent.system;
    if (agent.id === 'analyst' || agent.id === 'strategist') {
      const counts = {
        users: n('SELECT COUNT(*) n FROM users'), communities: n("SELECT COUNT(*) n FROM communities WHERE status='active'"),
        publishedBusinesses: n("SELECT COUNT(*) n FROM businesses WHERE status='published' AND demo=0"), pendingBusinesses: n("SELECT COUNT(*) n FROM businesses WHERE status='pending'"),
        partnerApplications: n('SELECT COUNT(*) n FROM partners'), approvedPartners: n("SELECT COUNT(*) n FROM partners WHERE status='approved'"),
        newMessages: n("SELECT COUNT(*) n FROM messages WHERE status='new'"), activeCampaigns: n("SELECT COUNT(*) n FROM campaigns WHERE status='active'"),
      };
      const byProvince = db.prepare("SELECT province, COUNT(*) communities, SUM(member_count) members FROM communities WHERE status='active' GROUP BY province ORDER BY members DESC").all();
      const partnersByProvince = db.prepare('SELECT province, COUNT(*) n FROM partners GROUP BY province ORDER BY n DESC').all();
      const campaigns = db.prepare('SELECT name,status,budget_zar,channels,goal FROM campaigns ORDER BY created_at DESC LIMIT 20').all();
      system += `\n\nLive BizBoost SA platform data (JSON):\n${JSON.stringify({ counts, byProvince, partnersByProvince, campaigns })}`;
    }
    await streamAgent(res, system, p.messages.slice(-20));
  }));

  r.get('/admin/marketing', ...guard, (req, res) => {
    const parse = row => ({ ...row, channels: JSON.parse(row.channels || '[]'), kpis: JSON.parse(row.kpis || '[]'), ai_generated: !!row.ai_generated });
    res.json({
      campaigns: db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC, id DESC').all().map(parse),
      content: db.prepare('SELECT * FROM content_items ORDER BY publish_date, id').all(),
    });
  });

  const campaignSchema = z.object({ name: z.string().trim().min(2).max(160), goal: z.string().max(1000).default(''), audience: z.string().max(1000).default(''),
    channels: z.array(z.string().max(60)).max(12).default([]), budget_zar: z.coerce.number().min(0).max(100000000).default(0),
    start_date: z.string().regex(DATE).optional().or(z.literal('')), end_date: z.string().regex(DATE).optional().or(z.literal('')),
    status: z.enum(['draft', 'active', 'paused', 'completed']).default('draft'), strategy: z.string().max(30000).default('') });

  r.post('/admin/campaigns', ...guard, wrap((req, res) => {
    const p = campaignSchema.parse(req.body);
    const info = db.prepare('INSERT INTO campaigns(name,goal,audience,channels,budget_zar,start_date,end_date,status,strategy) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(p.name, p.goal, p.audience, JSON.stringify(p.channels), p.budget_zar, p.start_date || null, p.end_date || null, p.status, p.strategy);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Campaign created.' });
  }));
  r.patch('/admin/campaigns/:id', ...guard, wrap((req, res) => {
    const p = campaignSchema.partial().parse(req.body); const keys = Object.keys(p); if (!keys.length) return res.json({ ok: true });
    const vals = keys.map(k => k === 'channels' ? JSON.stringify(p[k]) : (p[k] === '' && k.endsWith('_date') ? null : p[k]));
    db.prepare(`UPDATE campaigns SET ${keys.map(k => `${k}=?`).join(',')} WHERE id=?`).run(...vals, req.params.id);
    res.json({ message: 'Campaign updated.' });
  }));
  r.delete('/admin/campaigns/:id', ...guard, (req, res) => { db.prepare('DELETE FROM campaigns WHERE id=?').run(req.params.id); res.json({ message: 'Campaign deleted.' }); });

  const contentSchema = z.object({ campaign_id: z.coerce.number().int().nullable().optional(), publish_date: z.string().regex(DATE),
    channel: z.string().min(2).max(60), title: z.string().min(1).max(200), body: z.string().max(10000).default(''),
    status: z.enum(['idea', 'drafted', 'approved', 'scheduled', 'published']).default('idea') });
  r.post('/admin/content', ...guard, wrap((req, res) => {
    const p = contentSchema.parse(req.body);
    const info = db.prepare('INSERT INTO content_items(campaign_id,publish_date,channel,title,body,status) VALUES(?,?,?,?,?,?)').run(p.campaign_id || null, p.publish_date, p.channel, p.title, p.body, p.status);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Content added.' });
  }));
  r.patch('/admin/content/:id', ...guard, wrap((req, res) => {
    const p = contentSchema.partial().parse(req.body); const keys = Object.keys(p); if (!keys.length) return res.json({ ok: true });
    db.prepare(`UPDATE content_items SET ${keys.map(k => `${k}=?`).join(',')} WHERE id=?`).run(...keys.map(k => p[k] ?? null), req.params.id);
    res.json({ message: 'Content updated.' });
  }));
  r.delete('/admin/content/:id', ...guard, (req, res) => { db.prepare('DELETE FROM content_items WHERE id=?').run(req.params.id); res.json({ message: 'Content deleted.' }); });

  r.post('/admin/ai/autopilot', ...guard, wrap(async (req, res) => {
    const p = z.object({ brief: z.string().trim().min(20).max(6000), start_date: z.string().regex(DATE).optional() }).parse(req.body);
    let plan;
    try { plan = await planCampaign(p.brief); } catch (e) { return res.status(502).json({ error: e.message || 'The AI team could not finish the plan.' }); }
    const start = p.start_date || new Date().toISOString().slice(0, 10);
    const save = db.transaction(() => {
      const c = db.prepare("INSERT INTO campaigns(name,goal,audience,channels,budget_zar,start_date,end_date,status,strategy,kpis,brief,ai_generated) VALUES(?,?,?,?,?,?,?,'draft',?,?,?,1)")
        .run(plan.name, plan.goal, plan.audience, JSON.stringify(plan.channels), Math.max(0, plan.budget_zar || 0), start, day(start, Math.max(1, plan.duration_days || 30)), plan.strategy, JSON.stringify(plan.kpis), p.brief);
      const ins = db.prepare("INSERT INTO content_items(campaign_id,publish_date,channel,title,body,status) VALUES(?,?,?,?,?,'drafted')");
      for (const it of plan.content) ins.run(c.lastInsertRowid, day(start, Math.max(0, Math.min(60, it.day_offset))), it.channel.slice(0, 60), it.title.slice(0, 200), it.body.slice(0, 10000));
      return c.lastInsertRowid;
    });
    const id = save();
    res.status(201).json({ id, name: plan.name, contentCount: plan.content.length, message: `Campaign "${plan.name}" created with ${plan.content.length} content pieces.` });
  }));

  return r;
}
