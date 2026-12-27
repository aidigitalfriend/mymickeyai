-- Migration 0006: Newsletter Subscribers (Home Footer Subscription Bar)

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'home_footer',
  status TEXT NOT NULL DEFAULT 'subscribed',
  subscribed_at TEXT NOT NULL,
  welcome_email_sent_at TEXT,
  ip_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_status_date
  ON newsletter_subscribers (status, subscribed_at DESC);
