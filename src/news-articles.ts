import type { Story } from "./feed";
import backup from "./news-backup.json";
import { editorials } from "./news-editorial";
import { editorialSections } from "./editorial/content";

const duplicates: Record<string, string> = {
  "1488511": "1488476",
  "1485164": "1485169",
  "1484877": "1485439",
  "1482487": "1482577",
  "1482586": "1482577",
  "1479518": "1482577",
  "1472965": "1486881",
};

const sourceRoot = "https://www.gob.pe/institucion/";
const articleSlug = /^(\d+)-[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parts(url: string) {
  const [agency, , slug] = url.slice(sourceRoot.length).split("/");
  return { agency, slug, id: slug.split("-")[0] };
}

const knownStories = new Map(
  backup.stories.map((story) => [parts(story.url).id, story]),
);

function canonicalId(story: Story) {
  const { id } = parts(story.url);
  return duplicates[id] ?? id;
}

const publishedArticles = new Map(
  [...knownStories].flatMap(([id, story]) => {
    const editorial = editorials[id];
    if (duplicates[id] || !editorial) return [];
    const sections = editorialSections("news", id, [
      editorial.intro,
      editorial.details,
    ]);
    return [[id, { id, story, editorial, sections }] as const];
  }),
);

export const publishedStories = [...publishedArticles.values()].map(
  ({ story }) => story,
);

export function articlePath(story: Story) {
  const canonical = publishedArticles.get(canonicalId(story))?.story ?? story;
  const { agency, slug } = parts(canonical.url);
  return "/noticias/" + agency + "/" + slug + "/";
}

export function articleHeadline(story: Story) {
  return (
    publishedArticles.get(canonicalId(story))?.editorial.title ?? story.title
  );
}

export const indexedNewsPaths = publishedStories.map(articlePath);

export const newsShareCode = (id: string) => Number(id).toString(36);

const newsShareTargets = new Map(
  [...publishedArticles.values()].map(({ id, story }) => [
    newsShareCode(id),
    articlePath(story),
  ]),
);

export function findNewsShareTarget(code: string) {
  return newsShareTargets.get(code);
}

export function findArticle(agency?: string, slug?: string) {
  if (!agency || !slug || slug.length > 220) return;
  const id = slug.match(articleSlug)?.[1];
  if (!id) return;
  const story = knownStories.get(id);
  if (story?.url !== sourceRoot + agency + "/noticias/" + slug) return;
  const article = publishedArticles.get(canonicalId(story));
  if (article) return { ...article, path: articlePath(article.story) };
}
