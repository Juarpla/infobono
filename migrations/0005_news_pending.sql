CREATE TABLE IF NOT EXISTS news_pending (
  id TEXT PRIMARY KEY NOT NULL,
  source_date TEXT NOT NULL,
  state TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_run TEXT NOT NULL,
  updated INTEGER NOT NULL,
  archived TEXT
) STRICT;
