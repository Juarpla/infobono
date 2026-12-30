export const maxRecoveries = 3;
export const maxReviews = 1 + maxRecoveries;

export function lastRecoveryDay(firstReview) {
  return new Date(Date.parse(firstReview) + maxRecoveries * 86400000).toISOString().slice(0, 10);
}

// A queue entry waiting for its first review has not used any of its budget.
// Older rows already record the number of completed reviews, but not the first day.
export function reviewState(row, today) {
  const { attempts, firstReview, lastRecovery, archived } = row;
  if (archived || attempts >= maxReviews) return "exhausted";
  if (firstReview && today > lastRecoveryDay(firstReview)) return "expired";
  if (lastRecovery === today) return "waiting";
  return "ready";
}

export function reviewLabel(previous) {
  if (!previous) return "Revisión inicial";
  return `Recuperación ${previous} de ${maxRecoveries}`;
}

// A delayed/manual release can miss its normal slot. Reserve just the next one.
export function flyerSlot(day, hourMinute, recovery) {
  if (!recovery && hourMinute < "10:30") return [day, "10:30"];
  if (hourMinute < "15:30") return [day, "15:30"];
  return [new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10), "10:30"];
}

export const queueFlyerSql = `INSERT OR IGNORE INTO news_flyer_retries (share_path, retry_day, slot)
  SELECT '/n/' || share_code, ?, ? FROM news_articles WHERE id = ? AND published = ?`;

// A rerun must not consume another slot. Repeating a request from the same
// runner is safe if it lost the response. Never select a series already stored.
export const claimFlyersSql = `UPDATE news_flyer_retries SET claimed_by = ?
  WHERE retry_day = ? AND slot = ? AND (claimed_by IS NULL OR claimed_by = ?)
    AND NOT EXISTS (SELECT 1 FROM infographic_plans WHERE share_path = news_flyer_retries.share_path)
    AND EXISTS (SELECT 1 FROM news_articles WHERE '/n/' || share_code = news_flyer_retries.share_path
      AND date BETWEEN ? AND ?)
  RETURNING share_path`;

// Leave a lightweight record of exhausted topics so rediscovery cannot reset
// their budget. First review and last recovery are Lima dates in the JSON row.
export const syncPendingSql = `UPDATE news_pending SET archived = CASE
    WHEN source_date < ?1 THEN 'expired'
    WHEN EXISTS (SELECT 1 FROM news_articles a WHERE a.id = news_pending.id) THEN 'covered'
    ELSE 'exhausted' END
  WHERE archived IS NULL AND (source_date < ?1 OR attempts >= ${maxReviews}
    OR json_extract(payload, '$.firstReview') < ?2
    OR EXISTS (SELECT 1 FROM news_articles a WHERE a.id = news_pending.id))`;

export const savePendingSql = `INSERT INTO news_pending (id, source_date, state, payload, attempts, last_run, updated)
  SELECT ?1, ?2, ?3, json_set(?4, '$.firstReview', CASE WHEN ?5 = 1 THEN ?8 END), ?5, ?6, ?7
  WHERE NOT EXISTS (SELECT 1 FROM news_articles WHERE id = ?1)
  ON CONFLICT(id) DO UPDATE SET
    state = excluded.state, source_date = excluded.source_date,
    payload = json_set(excluded.payload,
      '$.firstReview', coalesce(json_extract(news_pending.payload, '$.firstReview'), ?8),
      '$.lastRecovery', CASE WHEN news_pending.attempts > 0 THEN ?8 END),
    attempts = news_pending.attempts + 1, last_run = excluded.last_run, updated = excluded.updated,
    archived = CASE WHEN news_pending.attempts + 1 >= ${maxReviews} THEN 'exhausted' END
  WHERE news_pending.archived IS NULL AND news_pending.attempts < ${maxReviews}
    AND news_pending.last_run <> excluded.last_run AND excluded.state <> 'pending'
    AND coalesce(json_extract(news_pending.payload, '$.lastRecovery'), '') <> ?8
    AND coalesce(json_extract(news_pending.payload, '$.firstReview'), ?8) >= ?9`;

export function firstEligibleReviewDay(today) {
  return new Date(Date.parse(today) - maxRecoveries * 86400000).toISOString().slice(0, 10);
}
