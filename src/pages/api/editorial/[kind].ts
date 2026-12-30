import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { editorialIdentity } from "../../../editorial/editorial-auth";
import { isRecentNews } from "../../../editorial/news-window.mjs";
import retrySchema from "../../../../migrations/0006_news_flyer_retries.sql?raw";
import { flyerSlot, queueFlyerSql } from "../../../editorial/retry-policy.mjs";
import { limaDay } from "../../../feed";
import {
  guideSubmission,
  guideTopic,
  meetsEditorialLength,
  newsReference,
  newsShareCode,
  newsSubmission,
} from "../../../editorial/publication.mjs";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET: APIRoute = async ({ request, params, url }) => {
  const kind = params.kind ?? "";
  if (!["noticias", "guias"].includes(kind) || (await editorialIdentity(request)) !== kind)
    return json({ error: "No autorizado" }, 401);
  if (kind === "guias") {
    const id = url.searchParams.get("id");
    if (id) {
      if (!guideTopic(id))
        return json({ error: "Guía fuera del catálogo" }, 422);
      const row = await env.DB.prepare(
        "SELECT title, who, steps, sections, reviewed FROM guides WHERE id = ?",
      )
        .bind(id)
        .first();
      return row ? json(row) : json({ error: "Guía inexistente" }, 404);
    }
    const { results } = await env.DB.prepare(
      "SELECT id, share_code, reviewed FROM guides",
    ).all();
    return json(results);
  }
  const { results } = await env.DB.prepare(
    `SELECT id, path, source_title AS title, date FROM news_articles
     UNION ALL SELECT article_id, path, '' AS title, '' AS date FROM news_aliases`,
  ).all();
  return json(results);
};

export const POST: APIRoute = async ({ request, params }) => {
  const kind = params.kind ?? "";
  if (!["noticias", "guias"].includes(kind) || (await editorialIdentity(request)) !== kind)
    return json({ error: "No autorizado" }, 401);
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) {
    return json({ error: "Se requiere JSON" }, 415);
  }
  let body: unknown;
  try {
    const input = await request.text();
    if (input.length > 50000)
      return json({ error: "Contenido demasiado largo" }, 413);
    body = JSON.parse(input);
  } catch {
    return json({ error: "JSON incorrecto" }, 400);
  }

  const now = new Date();
  const today = limaDay(now);
  if (kind === "noticias") {
    const parsed = newsSubmission.safeParse(body);
    if (!parsed.success || !meetsEditorialLength(parsed.data)) {
      return json({ error: "Noticia inválida" }, 422);
    }
    const article = parsed.data;
    const source = newsReference(article.source)!;
    if (!isRecentNews(article.date, today)) {
      return json({ error: "Fecha fuera de la ventana editorial" }, 422);
    }
    const insert = env.DB.prepare(
      `INSERT INTO news_articles (id, path, share_code, agency, date, source_title, url, image, headline, published, intro, details, sections)
       SELECT ?1, ?2, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM news_aliases WHERE path = ?2)
       ON CONFLICT DO NOTHING`,
    )
      .bind(
        source.id,
        source.path,
        await newsShareCode(source.id),
        article.agency,
        article.date,
        article.sourceTitle,
        source.url,
        article.image,
        article.headline,
        today,
        article.intro,
        article.details,
        JSON.stringify(article.sections),
      );
    const time = new Intl.DateTimeFormat("es-PE", {
      timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(now);
    const [day, slot] = flyerSlot(today, time, article.recovery === true);
    await env.DB.prepare(retrySchema).run();
    const [{ meta }] = await env.DB.batch([
      insert,
      env.DB.prepare(queueFlyerSql).bind(day, slot, source.id, today),
    ]);
    return json({ changed: meta.changes === 1, path: source.path });
  }

  const parsed = guideSubmission.safeParse(body);
  if (!parsed.success || !meetsEditorialLength(parsed.data)) {
    return json({ error: "Guía inválida" }, 422);
  }
  const guide = parsed.data;
  const topic = guideTopic(guide.id)!;
  const parts = [
    guide.title,
    guide.who,
    JSON.stringify(guide.steps),
    JSON.stringify(guide.sections),
    today,
  ] as const;
  if (guide.previousReview === null && !topic.shareCode)
    return json({ error: "Guía de revisión interna" }, 422);
  const query =
    guide.previousReview === null
      ? env.DB.prepare(
          `INSERT INTO guides (id, share_code, position, name, category, agency, url, title, who, steps, sections, reviewed)
         VALUES (?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM guides), ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT DO NOTHING`,
        ).bind(
          guide.id,
          topic.shareCode,
          topic.name,
          topic.category,
          topic.agency,
          topic.urls[0],
          ...parts,
        )
      : env.DB.prepare(
          `UPDATE guides SET title = ?, who = ?, steps = ?, sections = ?, reviewed = ?
         WHERE id = ? AND reviewed = ? AND reviewed < ?`,
        ).bind(...parts, guide.id, guide.previousReview, today);
  const { meta } = await query.run();
  return json({
    changed: meta.changes === 1,
    path: "/guias/" + guide.id + "/",
  });
};
