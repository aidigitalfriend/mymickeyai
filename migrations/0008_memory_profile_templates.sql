-- Migration 0008: Cloud-Synced User Profile, Extended Memory Vault & D1 Prompt Templates

-- 1. Extend existing user_memory table with active toggle, session source, and creation timestamp
ALTER TABLE user_memory ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE user_memory ADD COLUMN source_session_id TEXT;
ALTER TABLE user_memory ADD COLUMN created_at TEXT;

CREATE INDEX IF NOT EXISTS idx_user_memory_user_active_pinned
  ON user_memory (user_id, active, pinned DESC, updated_at DESC);

-- 2. User Profile table (rich cross-session identity & AI directive preferences)
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1,
  display_name TEXT NOT NULL DEFAULT '',
  age TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT '',
  profession TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT '',
  tech_stack TEXT NOT NULL DEFAULT '',
  expertise_level TEXT NOT NULL DEFAULT '',
  communication_style TEXT NOT NULL DEFAULT '',
  response_length TEXT NOT NULL DEFAULT '',
  custom_instructions TEXT NOT NULL DEFAULT '',
  goals_projects TEXT NOT NULL DEFAULT '',
  custom_notes_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Cloud-synced Prompt Templates table
CREATE TABLE IF NOT EXISTS prompt_templates (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  label TEXT NOT NULL,
  prompt TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  tone TEXT NOT NULL DEFAULT 'cyan',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_prompt_templates_user_updated
  ON prompt_templates (user_id, updated_at DESC);
