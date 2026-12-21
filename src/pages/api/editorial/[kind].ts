import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { limaDay } from "../../../feed";
import {
  guideSubmission,
  guideTopic,
  meetsEditorialLength,
  newsReference,
  newsSubmission,
  publicationAudience,
} from "../../../editorial/publication.mjs";

const issuer = "https://token.actions.githubusercontent.com";
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"), {
  timeoutDuration: 5000,
});
const branch = "refs/heads/main";
const workflowPrefix = "Juarpla/infobono/.github/workflows/";

async function authorize(request: Request, kind: string) {
  const token = request.headers
    .get("Authorization")
    ?.match(/^Bearer ([\w.-]{20,8000})$/)?.[1];
  if (!token || !["noticias", "guias"].includes(kind)) return false;
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience: publicationAudience,
      algorithms: ["RS256"],
      maxTokenAge: "10 minutes",
      requiredClaims: ["exp", "iat", "nbf"],
    });
    return (
      payload.repository_id === "1497459289" &&
      payload.ref === branch &&
      payload.workflow_ref ===
        workflowPrefix + "editorial-" + kind + ".yml@" + branch &&
      ["schedule", "workflow_dispatch"].includes(String(payload.event_name))
    );
  } catch {
    return false;
  }
}

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET: APIRoute = async ({ request, params, url }) => {
  const kind = params.kind ?? "";
  if (!(await authorize(request, kind)))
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
  if (!(await authorize(request, kind)))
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

  const today = limaDay();
  if (kind === "noticias") {
    const parsed = newsSubmission.safeParse(body);
    if (!parsed.success || !meetsEditorialLength(parsed.data)) {
      return json({ error: "Noticia inválida" }, 422);
    }
    const article = parsed.data;
    const source = newsReference(article.source)!;
    if (
      article.date > today ||
      Date.parse(today) - Date.parse(article.date) > 10 * 86400000
    ) {
      return json({ error: "Fecha fuera de la ventana editorial" }, 422);
    }
    const { meta } = await env.DB.prepare(
      `INSERT INTO news_articles (id, path, share_code, agency, date, source_title, url, image, headline, published, intro, details, sections)
       SELECT ?1, ?2, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM news_aliases WHERE path = ?2)
       ON CONFLICT DO NOTHING`,
    )
      .bind(
        source.id,
        source.path,
        Number(source.id).toString(36),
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
      )
      .run();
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
