import type { APIContext } from "astro";
import { env } from "cloudflare:workers";
import type { Story } from "../feed";
import { pressSources } from "./press-sources.mjs";

type Context = Pick<APIContext, "url" | "locals">;
type Section = { heading: string; paragraphs: string[] };

export type GuideSummary = {
  id: string;
  share_code: string;
  name: string;
  category: string;
  agency: string;
  title: string;
  who: string;
};

type GuideRow = GuideSummary & {
  url: string;
  steps: string;
  sections: string;
  reviewed: string;
};

export type PublishedStory = Story & {
  path: string;
  headline: string;
  share_code: string;
};

type ArticleRow = PublishedStory & {
  id: string;
  published: string;
  intro: string;
  details: string;
  sections: string;
  guide_id: string | null;
  guide_share_code: string | null;
  guide_name: string | null;
};

const guideColumns = "id, share_code, name, category, agency, title, who";
const newsColumns =
  "path, share_code, source_title AS title, headline, agency, date, url, image";
const freshnessMs = 5 * 60 * 1000;

async function readCached<T>(
  { url, locals }: Context,
  path: string,
  load: () => Promise<T>,
): Promise<T> {
  if (import.meta.env.DEV) return load();

  const key = new Request(new URL("/_infobono/editorial-v2/" + path, url));
  const cache = await caches.open("infobono-editorial").catch(() => null);
  if (!cache) return load();

  const store = async (data: T) => {
    if (data === null) {
      await cache.delete(key);
      return;
    }
    await cache.put(
      key,
      Response.json(
        { updated: Date.now(), data },
        {
          headers: { "Cache-Control": "max-age=86400" },
        },
      ),
    );
  };

  const hit = await cache.match(key).catch(() => undefined);
  const cached = (await hit?.json().catch(() => null)) as
    { updated: number; data: T } | null | undefined;
  if (cached) {
    if (Date.now() - cached.updated >= freshnessMs) {
      locals.cfContext.waitUntil(load().then(store).catch(console.warn));
    }
    return cached.data;
  }

  const data = await load();
  if (data !== null)
    locals.cfContext.waitUntil(store(data).catch(console.warn));
  return data;
}

export function getPortalContent(context: Context) {
  return readCached(context, "portada", async () => {
    const [guides, news] = await env.DB.batch([
      env.DB.prepare(
        `SELECT ${guideColumns} FROM guides ORDER BY position, id`,
      ),
      env.DB.prepare(
        `SELECT ${newsColumns} FROM news_articles ORDER BY date DESC, id DESC LIMIT 100`,
      ),
    ]);
    return {
      guides: guides.results as GuideSummary[],
      news: news.results as PublishedStory[],
    };
  });
}

export function getGuide(context: Context, id: string) {
  return readCached(context, "guia/" + id, async () => {
    const row = await env.DB.prepare(
      `SELECT ${guideColumns}, url, steps, sections, reviewed FROM guides WHERE id = ?`,
    )
      .bind(id)
      .first<GuideRow>();
    return (
      row && {
        ...row,
        steps: JSON.parse(row.steps) as string[],
        sections: JSON.parse(row.sections) as Section[],
      }
    );
  });
}

export function getArticle(context: Context, path: string) {
  return readCached(context, "noticia" + path, async () => {
    const row = await env.DB.prepare(
      `SELECT news_articles.*, source_title AS title, guides.name AS guide_name, guides.share_code AS guide_share_code
       FROM news_articles LEFT JOIN guides ON guides.id = news_articles.guide_id
       WHERE path = ?1 OR news_articles.id = (SELECT article_id FROM news_aliases WHERE path = ?1)
       ORDER BY path = ?1 DESC LIMIT 1`,
    )
      .bind(path)
      .first<ArticleRow>();
    return row && { ...row, sections: JSON.parse(row.sections) as Section[] };
  });
}

export function getArticleBySlug(context: Context, agency: string, slug: string) {
  if (
    !/^[a-z0-9-]{1,70}$/.test(agency) ||
    slug.length > 220 ||
    !(Object.hasOwn(pressSources, agency)
      ? /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
      : /^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
  ) {
    return null;
  }
  return getArticle(context, `/noticias/${agency}/${slug}/`);
}

export function getShareTarget(
  context: Context,
  kind: "g" | "n",
  code: string,
) {
  return readCached(context, `enlace/${kind}/${code}`, () =>
    env.DB.prepare(
      kind === "g"
        ? "SELECT '/guias/' || id || '/' AS path FROM guides WHERE share_code = ?"
        : "SELECT path FROM news_articles WHERE share_code = ?",
    )
      .bind(code)
      .first<string>("path"),
  );
}

export function getContentPaths(context: Context) {
  return readCached(context, "sitemap", async () => {
    const { results } = await env.DB.prepare(
      `SELECT '/guias/' || id || '/' AS path FROM guides
       UNION ALL SELECT path FROM news_articles ORDER BY path`,
    ).all<{ path: string }>();
    return results.map(({ path }) => path);
  });
}

export function getGuideCatalog(context: Context) {
  return readCached(context, "catalogo-guias", async () => {
    const { results } = await env.DB.prepare(
      `SELECT ${guideColumns} FROM guides ORDER BY position, id`,
    ).all<GuideSummary>();
    return results;
  });
}

export function getNewsArchive(
  context: Context,
  page: number,
  pageSize: number,
) {
  return readCached(
    context,
    `archivo-noticias/${pageSize}/${page}`,
    async () => {
      const [count, news] = await env.DB.batch([
        env.DB.prepare("SELECT COUNT(*) AS total FROM news_articles"),
        env.DB.prepare(
          `SELECT ${newsColumns} FROM news_articles ORDER BY date DESC, id DESC LIMIT ? OFFSET ?`,
        ).bind(pageSize, (page - 1) * pageSize),
      ]);
      const stories = news.results as PublishedStory[];
      if (page > 1 && stories.length === 0) return null;
      return { stories, total: (count.results[0] as { total: number }).total };
    },
  );
}
