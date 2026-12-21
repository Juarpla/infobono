CREATE TABLE IF NOT EXISTS infographic_covers (
  share_path TEXT PRIMARY KEY NOT NULL,
  source TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('official', 'illustration', 'thematic')),
  artwork TEXT,
  CHECK ((mode = 'illustration') = (artwork IS NOT NULL))
) STRICT;
