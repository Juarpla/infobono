import type { APIRoute } from "astro";
import { z } from "astro/zod";
import { env } from "cloudflare:workers";
import schema from "../../../../migrations/0005_news_pending.sql?raw";
import { editorialIdentity } from "../../../editorial/editorial-auth";
import { firstNewsDay, isRecentNews } from "../../../editorial/news-window.mjs";
import { newsReference } from "../../../editorial/publication.mjs";
import { firstEligibleReviewDay, reviewState, savePendingSql, syncPendingSql } from "../../../editorial/retry-policy.mjs";
import { limaDay } from "../../../feed";

const source = z.string().refine(value => newsReference(value)?.url === value);
const entry = z.object({
  source,
  title: z.string().max(600),
  date: z.string().date(),
  related: z.array(source).max(8),
  background: z.array(source).max(6),
  findings: z.array(z.string().max(600)).max(8),
  draft: z.record(z.string(), z.unknown()).nullable(),
  status: z.enum(["skip", "format", "length", "numbers", "audit", "media", "error", "publication", "pending"]),
});
const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), item: entry, run: z.string().max(100).min(1) }),
  z.object({ action: z.literal("close"), source, reason: z.enum(["covered", "expired"]) }),
  z.object({ action: z.literal("sync") }),
]);

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export const GET: APIRoute = async ({ request, url }) => {
  if (await editorialIdentity(request) !== "noticias") return json({ error: "No autorizado" }, 401);
  const db = env.DB;
  // Workers Builds deploys the Worker independently of the local D1 migrations.
  await db.prepare(schema).run();
  const today = limaDay();
  const history = url.searchParams.get("history") === "true";
  const { results } = await db.prepare(
    `SELECT CASE WHEN archived IS NULL THEN payload ELSE json_remove(payload, '$.draft') END AS payload,
       attempts, archived FROM news_pending
     WHERE (archived IS NULL OR archived = 'exhausted') AND source_date >= ?
       AND NOT EXISTS (SELECT 1 FROM news_articles a WHERE a.id = news_pending.id)
     ORDER BY updated, source_date, id`,
  ).bind(firstNewsDay(today)).all<{ payload: string; attempts: number; archived: string | null }>();
  return json(results.flatMap(row => {
    const item = { ...JSON.parse(row.payload), attempts: row.attempts, archived: row.archived };
    const state = reviewState(item, today);
    if (state === "ready") return [{ ...item, reviewState: state }];
    if (!history) return [];
    return [{ source: item.source, title: item.title, date: item.date, related: item.related,
      background: [], attempts: row.attempts, reviewState: state }];
  }));
};

export const POST: APIRoute = async ({ request }) => {
  if (await editorialIdentity(request) !== "noticias") return json({ error: "No autorizado" }, 401);
  const input = await request.text();
  if (input.length > 65000) return json({ error: "Pendiente demasiado largo" }, 413);
  let data;
  try {
    data = command.safeParse(JSON.parse(input));
  } catch {
    return json({ error: "JSON incorrecto" }, 400);
  }
  if (!data.success) return json({ error: "Pendiente inválido" }, 422);
  const op = data.data;
  const db = env.DB;
  const today = limaDay();
  if (op.action === "sync") {
    await db.prepare(schema).run();
    const result = await db.prepare(syncPendingSql).bind(firstNewsDay(today), firstEligibleReviewDay(today)).run();
    return json({ archived: result.meta.changes });
  }
  if (op.action === "close") {
    await db.prepare("UPDATE news_pending SET archived = ? WHERE id = ? AND archived IS NULL")
      .bind(op.reason, newsReference(op.source)!.id).run();
    return json({ closed: true });
  }
  const { item, run } = op;
  if (!isRecentNews(item.date, today)) return json({ error: "Fecha fuera de plazo" }, 422);
  const id = newsReference(item.source)!.id;
  const attempted = item.status === "pending" ? 0 : 1;
  const result = await db.prepare(savePendingSql)
    .bind(id, item.date, item.status, JSON.stringify(item), attempted, run, Date.now(), today, firstEligibleReviewDay(today))
    .run();
  return json({ saved: result.meta.changes === 1 });
};
