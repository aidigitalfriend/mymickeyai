-- Migration 0007: Abuse, Security & Policy Reports (/reports -> POST /api/reports)

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  report_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  module_or_agent TEXT,
  incident_timestamp TEXT,
  description TEXT NOT NULL,
  evidence TEXT,
  actions_taken TEXT,
  contact_preference TEXT NOT NULL DEFAULT 'email',
  agree_to_terms INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open',
  ip_hash TEXT,
  country TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_status_created
  ON reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_type_severity
  ON reports (report_type, severity, created_at DESC);
