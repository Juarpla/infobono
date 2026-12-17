import { load } from "cheerio";
import { agencies, type Story } from "./feed";
import backup from "./news-backup.json";
import { editorials } from "./news-editorial";
import editorialContent from "./editorial/news.json";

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
const knownStories = new Map(
  backup.stories.map((story) => [parts(story.url).slug.split("-")[0], story]),
);

function parts(url: string) {
  const [agency, , slug] = url.slice(sourceRoot.length).split("/");
  return { agency, slug };
}

function primary(story: Story) {
  const id = parts(story.url).slug.split("-")[0];
  return knownStories.get(duplicates[id]) ?? story;
}

export function articlePath(story: Story) {
  const { agency, slug } = parts(primary(story).url);
  return "/noticias/" + agency + "/" + slug + "/";
}

export function articleHeadline(story: Story) {
  const id = parts(primary(story).url).slug.split("-")[0];
  return editorials[id]?.title ?? story.title;
}

export const indexedNewsPaths = [
  ...new Set(
    backup.stories
      .filter((story) => {
        const id = parts(primary(story).url).slug.split("-")[0];
        return Boolean(editorials[id]);
      })
      .map(articlePath),
  ),
];

const months = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
function parsePublishedDate(text: string) {
  const match = text.match(
    /(\d{1,2}) de ([a-z]+) de (\d{4})\s*-\s*\d{1,2}:\d{2}/i,
  );
  if (!match) return;
  const month =
    months.indexOf(match[2].toLowerCase().replace("septiembre", "setiembre")) +
    1;
  if (month)
    return (
      match[3] +
      "-" +
      String(month).padStart(2, "0") +
      "-" +
      match[1].padStart(2, "0")
    );
}

function shortExcerpt(description?: string) {
  const text = description?.replace(/\s+/g, " ").trim();
  if (!text) return;
  const words = text.split(" ");
  return words.length > 22
    ? words
        .slice(0, 22)
        .join(" ")
        .replace(/[.,:;]$/, "") + "…"
    : text;
}

export async function findArticle(agency?: string, slug?: string) {
  if (!agency || !slug || !Object.hasOwn(agencies, agency) || slug.length > 220)
    return;
  const id = slug.match(articleSlug)?.[1];
  if (!id) return;

  const url = sourceRoot + agency + "/noticias/" + slug;
  let story: Story | undefined = knownStories.get(id);
  if (story && story.url !== url) return;
  if (!story) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(4500),
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: { "200": 3600, "404": 300, "500-599": 0 },
      },
    } as RequestInit);
    if (response.status === 404 || response.status === 410) return;
    if (!response.ok) throw Error("No se pudo consultar Gob.pe");
    const $ = load(await response.text());
    if ($('meta[property="og:url"]').attr("content") !== url) return;
    const title = $("main h1").first().text().trim();
    const date = parsePublishedDate(
      $("main p")
        .map((_, p) => $(p).text())
        .get()
        .join(" "),
    );
    if (!title || !date) return;
    const picture = $('meta[property="og:image"]').attr("content");
    story = {
      agency: agencies[agency as keyof typeof agencies],
      title,
      date,
      url,
      image: picture?.startsWith("https://cdn.www.gob.pe/") ? picture : "",
      excerpt: shortExcerpt($('meta[name="description"]').attr("content")),
    };
  }

  const editorialId = parts(primary(story).url).slug.split("-")[0];
  const editorial = editorials[editorialId];
  const sections =
    editorialContent[editorialId as keyof typeof editorialContent] ?? [];
  return { story, editorial, sections, path: articlePath(story) };
}
