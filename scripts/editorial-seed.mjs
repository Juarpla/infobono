import guides from "../src/guides.json" with { type: "json" };
import backup from "../src/news-backup.json" with { type: "json" };
import { editorials } from "../src/news-editorial.ts";
import { editorialSections } from "../src/editorial/content.ts";

const duplicateIds = {
  1488511: "1488476",
  1485164: "1485169",
  1484877: "1485439",
  1482487: "1482577",
  1482586: "1482577",
  1479518: "1482577",
  1472965: "1486881",
};

const knownStories = backup.stories.map((story) => {
  const match = new URL(story.url).pathname.match(
    /^\/institucion\/([a-z0-9-]+)\/noticias\/((\d+)-[a-z0-9-]+)$/,
  );
  if (!match) throw new Error(`URL de noticia desconocida: ${story.url}`);
  const [, agency, slug, id] = match;
  return { id, path: `/noticias/${agency}/${slug}/`, story };
});

function literal(value) {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return "'" + value.replaceAll("'", "''") + "'";
}

function insert(table, row, key = "id") {
  return `INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.values(row).map(literal).join(", ")}) ON CONFLICT (${key}) DO NOTHING;`;
}

const statements = guides.map((guide, position) =>
  insert("guides", {
    id: guide.id,
    share_code: guide.shareCode,
    position,
    name: guide.name,
    category: guide.category,
    agency: guide.agency,
    url: guide.url,
    title: guide.title,
    who: guide.who,
    steps: JSON.stringify(guide.steps),
    sections: JSON.stringify(
      editorialSections("guides", guide.id, [guide.who, ...guide.steps]),
    ),
    reviewed: "2026-12-17",
  }),
);

const articles = knownStories.filter(
  ({ id }) => !duplicateIds[id] && editorials[id],
);
for (const { id, path, story } of articles) {
  const { title, published, intro, details, guide } = editorials[id];
  statements.push(
    insert("news_articles", {
      id,
      path,
      share_code: Number(id).toString(36),
      agency: story.agency,
      date: story.date,
      source_title: story.title,
      url: story.url,
      image: story.image,
      headline: title,
      published,
      intro,
      details,
      guide_id: guide ?? null,
      sections: JSON.stringify(editorialSections("news", id, [intro, details])),
    }),
  );
}

const articleIds = new Set(articles.map(({ id }) => id));
for (const { id, path } of knownStories) {
  const canonicalId = duplicateIds[id];
  if (canonicalId && articleIds.has(canonicalId)) {
    statements.push(
      insert("news_aliases", { path, article_id: canonicalId }, "path"),
    );
  }
}

process.stdout.write(statements.join("\n") + "\n");
