import { env } from "cloudflare:workers";
import schema from "../../migrations/0003_infographics.sql?raw";
import coverSchema from "../../migrations/0004_infographic_covers.sql?raw";
import { buildFlyerBrief, type FlyerBrief, type GuideFlyerSource, type NewsFlyerSource } from "./flyer-brief";
import { editorialCover, type Flyer, type MediaKind } from "./flyer-content";
import { firstNewsDay } from "./news-window.mjs";

type NewsRow = Omit<NewsFlyerSource, "sections"> & { share_code: string; sections: string };
type GuideRow = Omit<GuideFlyerSource, "sections" | "steps"> & { share_code: string; sections: string; steps: string };
type Stored = { revision: string; slides: string };

function missingTable(error: unknown, table = "infographic_plans") {
  return String(error).includes("no such table: " + table);
}

export async function loadFlyerBriefs(kind: MediaKind, today: string, code?: string) {
  if (kind === "n") {
    const { results } = await env.DB.prepare(
      `SELECT id, share_code, headline, agency, date, image, intro, details, sections FROM news_articles
       WHERE date BETWEEN ?1 AND ?2 AND (?3 IS NULL OR share_code = ?3) ORDER BY date DESC, id DESC`,
    ).bind(firstNewsDay(today), today, code ?? null).all<NewsRow>();
    return Promise.all(results.map(({ share_code, sections, ...row }) =>
      buildFlyerBrief("n", share_code, { ...row, sections: JSON.parse(sections) }),
    ));
  }
  const { results } = await env.DB.prepare(
    `SELECT share_code, name, category, agency, title, who, steps, sections, reviewed FROM guides
     WHERE (?1 IS NULL OR share_code = ?1) ORDER BY position, id`,
  ).bind(code ?? null).all<GuideRow>();
  return Promise.all(results.map(({ share_code, steps, sections, ...row }) =>
    buildFlyerBrief("g", share_code, { ...row, steps: JSON.parse(steps), sections: JSON.parse(sections) }),
  ));
}

export async function storedFlyer(brief: FlyerBrief): Promise<Flyer> {
  try {
    const stored = await env.DB.prepare("SELECT revision, slides FROM infographic_plans WHERE share_path = ?")
      .bind(brief.flyer.sharePath).first<Stored>();
    if (stored && (stored.revision === brief.revision || stored.revision === brief.priorRevision))
      return { ...brief.flyer, slides: JSON.parse(stored.slides) };
  } catch (error) {
    if (!missingTable(error)) throw error;
  }
  return brief.flyer;
}

export async function pendingFlyers(briefs: FlyerBrief[]) {
  try {
    const { results } = await env.DB.prepare("SELECT share_path, revision FROM infographic_plans")
      .all<{ share_path: string; revision: string }>();
    const saved = new Map(results.map(({ share_path, revision }) => [share_path, revision]));
    return briefs.filter(({ flyer, revision }) => saved.get(flyer.sharePath) !== revision);
  } catch (error) {
    if (!missingTable(error)) throw error;
    return briefs;
  }
}

export type CoverDecision = { mode: "official" | "illustration" | "thematic"; artwork?: string };

export async function publishedCover(flyer: Flyer): Promise<Flyer> {
  const editorial = editorialCover(flyer);
  if (editorial !== flyer) return editorial;
  try {
    const mode = await env.DB.prepare("SELECT mode FROM infographic_covers WHERE share_path = ? AND source = ?")
      .bind(flyer.sharePath, flyer.photo).first<string>("mode");
    if (mode === "illustration") return { ...flyer, photo: flyer.sharePath + "/foto", photoIllustrative: true };
    if (mode === "thematic") return { ...flyer, photo: "" };
  } catch (error) {
    if (!missingTable(error, "infographic_covers")) throw error;
  }
  return flyer;
}

export async function coverImage(path: string) {
  const artwork = await env.DB.prepare(
    "SELECT artwork FROM infographic_covers WHERE share_path = ? AND mode = 'illustration'",
  ).bind(path).first<string>("artwork");
  if (!artwork) return null;
  return new Blob([Uint8Array.from(atob(artwork), (byte) => byte.charCodeAt(0))], { type: "image/webp" });
}

export async function storeFlyer(brief: FlyerBrief, flyer: Flyer, cover?: CoverDecision) {
  const plan = env.DB.prepare(
    `INSERT INTO infographic_plans (share_path, revision, slides, generated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(share_path) DO UPDATE SET revision = excluded.revision,
       slides = excluded.slides, generated_at = excluded.generated_at`,
  ).bind(flyer.sharePath, brief.revision, JSON.stringify(flyer.slides), new Date().toISOString());
  const image = cover && env.DB.prepare(
    `INSERT INTO infographic_covers (share_path, source, mode, artwork)
     VALUES (?, ?, ?, ?) ON CONFLICT(share_path) DO UPDATE SET source = excluded.source,
       mode = excluded.mode, artwork = excluded.artwork`,
  ).bind(flyer.sharePath, brief.flyer.photo, cover.mode, cover.artwork ?? null);
  const write = () => image ? env.DB.batch([plan, image]) : plan.run();
  try {
    await write();
  } catch (error) {
    if (!missingTable(error) && !missingTable(error, "infographic_covers")) throw error;
    await env.DB.prepare(schema).run();
    if (image) await env.DB.prepare(coverSchema).run();
    await write();
  }
}
