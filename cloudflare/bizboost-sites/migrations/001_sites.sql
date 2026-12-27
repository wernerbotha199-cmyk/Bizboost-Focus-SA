-- Additive only: new tables, nothing in existing tables is altered. Safe to re-run.
CREATE TABLE IF NOT EXISTS bbs_access (
  member_id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active',            -- active | suspended
  membership_state TEXT NOT NULL DEFAULT 'active',  -- active | cancellation_pending | deactivation_scheduled | deactivated | reinstated
  commitment_start TEXT, commitment_end TEXT,       -- 12-month commitment
  paid_until TEXT,                                  -- admin-managed payment verification
  cancelled_at TEXT, deactivate_at TEXT, deactivated_at TEXT, reinstated_at TEXT,
  created TEXT NOT NULL, updated TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bbs_sites (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL UNIQUE,                   -- one basic site per member
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft',             -- draft | published | suspended | deactivated
  draft_json TEXT NOT NULL DEFAULT '{}',
  published_json TEXT, published_html TEXT,
  version INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL, updated TEXT NOT NULL, published_at TEXT
);
CREATE TABLE IF NOT EXISTS bbs_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, site_id TEXT NOT NULL, version INTEGER NOT NULL,
  content_json TEXT NOT NULL, created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bbs_assets (
  id TEXT PRIMARY KEY, member_id TEXT NOT NULL, site_id TEXT NOT NULL, mime TEXT NOT NULL,
  bytes BLOB NOT NULL, size INTEGER NOT NULL, created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bbs_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, actor TEXT, member_id TEXT, action TEXT NOT NULL, detail TEXT
);
CREATE TABLE IF NOT EXISTS bbs_enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, site_id TEXT NOT NULL, at TEXT NOT NULL,
  name TEXT, contact TEXT, message TEXT, consent INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS bbs_ai_usage (member_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (member_id, day));
CREATE TABLE IF NOT EXISTS bbs_settings (k TEXT PRIMARY KEY, v TEXT);
INSERT OR IGNORE INTO bbs_settings (k, v) VALUES ('deactivate_days','14'), ('retention_days','365'), ('ai_daily_limit','10'), ('commitment_months','12');
CREATE INDEX IF NOT EXISTS bbs_sites_status ON bbs_sites(status);
CREATE INDEX IF NOT EXISTS bbs_access_deact ON bbs_access(membership_state, deactivate_at);
