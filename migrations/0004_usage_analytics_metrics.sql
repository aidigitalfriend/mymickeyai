-- My Mickey AI — Usage Analytics Metrics (0004_usage_analytics_metrics.sql)
-- Adds tokens_used and status tracking to usage_logs for live interactive analytics

ALTER TABLE usage_logs ADD COLUMN tokens_used INTEGER NOT NULL DEFAULT 0;
ALTER TABLE usage_logs ADD COLUMN status TEXT NOT NULL DEFAULT 'ok';

CREATE INDEX IF NOT EXISTS idx_usage_logs_user_status_created ON usage_logs(user_id, status, created_at DESC);
