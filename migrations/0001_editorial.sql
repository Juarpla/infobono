CREATE TABLE IF NOT EXISTS guides (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) BETWEEN 1 AND 100 AND id NOT GLOB '*[^a-z0-9-]*'),
  share_code TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  agency TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  who TEXT NOT NULL,
  steps TEXT NOT NULL CHECK (json_valid(steps) AND json_type(steps) = 'array'),
  sections TEXT NOT NULL CHECK (json_valid(sections) AND json_type(sections) = 'array'),
  reviewed TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS news_articles (
  id TEXT PRIMARY KEY NOT NULL,
  path TEXT NOT NULL UNIQUE CHECK (
    path GLOB '/noticias/*/*/' AND path NOT GLOB '*[^a-z0-9/-]*'
  ),
  share_code TEXT NOT NULL UNIQUE,
  agency TEXT NOT NULL,
  date TEXT NOT NULL,
  source_title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  image TEXT NOT NULL,
  headline TEXT NOT NULL,
  published TEXT NOT NULL,
  intro TEXT NOT NULL,
  details TEXT NOT NULL,
  guide_id TEXT REFERENCES guides(id) ON DELETE SET NULL,
  sections TEXT NOT NULL CHECK (json_valid(sections) AND json_type(sections) = 'array')
) STRICT;

CREATE TABLE IF NOT EXISTS news_aliases (
  path TEXT PRIMARY KEY NOT NULL,
  article_id TEXT NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE
) STRICT;

CREATE INDEX IF NOT EXISTS guides_position ON guides (position, id);
CREATE INDEX IF NOT EXISTS news_articles_date ON news_articles (date DESC, id DESC);
