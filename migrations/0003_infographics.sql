CREATE TABLE IF NOT EXISTS infographic_plans (
  share_path TEXT PRIMARY KEY NOT NULL,
  revision TEXT NOT NULL,
  slides TEXT NOT NULL CHECK (json_valid(slides) AND json_array_length(slides) = 4),
  generated_at TEXT NOT NULL
) STRICT;
