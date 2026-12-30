CREATE TABLE IF NOT EXISTS news_flyer_retries (
  share_path TEXT PRIMARY KEY NOT NULL,
  retry_day TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('10:30', '15:30')),
  claimed_by TEXT
) STRICT;
