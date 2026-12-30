import type { APIRoute } from "astro";
import { editorialIdentity } from "../../../editorial/editorial-auth";
import { applyFlyerSelection } from "../../../editorial/flyer-brief";
import {
  loadFlyerBriefs, pendingFlyers, publishedCover, storedFlyer, storeFlyer, type CoverDecision,
} from "../../../editorial/flyer-store";
import { env } from "cloudflare:workers";
import retrySchema from "../../../../migrations/0006_news_flyer_retries.sql?raw";
import planSchema from "../../../../migrations/0003_infographics.sql?raw";
import { claimFlyersSql } from "../../../editorial/retry-policy.mjs";
import { firstNewsDay } from "../../../editorial/news-window.mjs";
import { limaDay } from "../../../feed";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function validatedCover(input: unknown): CoverDecision | null {
  if (!input || typeof input !== "object") return null;
  const { mode, artwork } = input as { mode?: unknown; artwork?: unknown };
  if (mode === "official" || mode === "thematic") return artwork === undefined ? { mode } : null;
  if (mode !== "illustration" || typeof artwork !== "string" || artwork.length < 24 ||
    artwork.length > 180000 || artwork.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(artwork))
    return null;
  const signature = atob(artwork.slice(0, 16));
  return signature.startsWith("RIFF") && signature.endsWith("WEBP") ? { mode, artwork } : null;
}

export const GET: APIRoute = async ({ request, url }) => {
  if ((await editorialIdentity(request)) !== "infografias") return json({ error: "No autorizado" }, 401);
  const scope = url.searchParams.get("tipo");
  if (scope !== "n" && scope !== "g") return json({ error: "Tipo inválido" }, 422);
  const briefs = await loadFlyerBriefs(scope, limaDay());
  const selected = url.searchParams.get("pendientes") === "true" ? await pendingFlyers(briefs) : briefs;
  if (url.searchParams.get("publicadas") !== "true") return json(selected);
  const catalog = await Promise.all(selected.map(async (brief) => {
    const flyer = await storedFlyer(brief);
    return { flyer: scope === "n" ? await publishedCover(flyer) : flyer };
  }));
  return json(catalog);
};

export const POST: APIRoute = async ({ request }) => {
  const identity = await editorialIdentity(request);
  if (!identity) return json({ error: "No autorizado" }, 401);
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    return json({ error: "Se requiere JSON" }, 415);

  let body: { action?: unknown; slot?: unknown; run?: unknown; path?: unknown; revision?: unknown; selection?: unknown; cover?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 182000) return json({ error: "Cuerpo demasiado largo" }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") return json({ error: "JSON incorrecto" }, 400);
  } catch {
    return json({ error: "JSON incorrecto" }, 400);
  }
  if (body.action === "claim") {
    if (identity !== "infografias") return json({ error: "No autorizado" }, 401);
    if ((body.slot !== "10:30" && body.slot !== "15:30") ||
      typeof body.run !== "string" || !/^\d+-\d+$/.test(body.run))
      return json({ error: "Turno inválido" }, 422);
    const today = limaDay();
    await env.DB.prepare(retrySchema).run();
    await env.DB.prepare(planSchema).run();
    const { results } = await env.DB.prepare(claimFlyersSql)
      .bind(body.run, today, body.slot, body.run, firstNewsDay(today), today)
      .all<{ share_path: string }>();
    return json(results.map(row => row.share_path));
  }
  const match = typeof body.path === "string" && /^\/([gn])\/([a-z0-9]{1,12})$/.exec(body.path);
  if (!match || typeof body.revision !== "string") return json({ error: "Identificador inválido" }, 422);
  const kind = match[1] === "g" ? "g" : "n";
  if (identity !== "infografias" && identity !== (kind === "g" ? "guias" : "noticias"))
    return json({ error: "No autorizado" }, 401);
  const cover = validatedCover(body.cover);
  if (body.cover !== undefined && (!cover || kind !== "n"))
    return json({ error: "Portada inválida" }, 422);

  const [brief] = await loadFlyerBriefs(kind, limaDay(), match[2]);
  if (!brief || brief.revision !== body.revision)
    return json({ error: "La publicación cambió o está fuera de la ventana editorial" }, 409);
  let flyer;
  try {
    flyer = applyFlyerSelection(brief, body.selection);
  } catch {
    return json({ error: "Selección de láminas inválida" }, 422);
  }
  await storeFlyer(brief, flyer, cover ?? undefined);
  return json({ path: flyer.sharePath + "/media", slides: flyer.slides.length });
};
