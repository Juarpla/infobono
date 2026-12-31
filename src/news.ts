import backup from "./news-backup.json";
import { limaDay, refresh, selectNews } from "./feed";
import type { PublishedStory } from "./editorial/database";

type Snapshot = typeof backup & { partial: boolean; checkedAt: number };
type RequestContext = { waitUntil(task: Promise<void>): void };

let snapshot: Snapshot = { ...backup, partial: false, checkedAt: 0 };
let refreshing = false;
const retryDelay = 60 * 60 * 1000;

function needsRefresh(day: string) {
  return (
    (snapshot.day !== day || snapshot.partial) &&
    Date.now() >= snapshot.checkedAt + retryDelay
  );
}

async function restore(key: string, day: string) {
  try {
    const cache = await caches.open("infobono-news");
    const response = await cache.match(key);
    const saved = response && ((await response.json()) as Snapshot);
    if (
      saved &&
      saved.checkedAt > snapshot.checkedAt &&
      saved.day >= backup.day &&
      saved.day <= day &&
      Array.isArray(saved.stories) &&
      selectNews(saved.stories, saved.day).featured.length >= 2
    ) {
      snapshot = saved;
    }
    return cache;
  } catch (error) {
    console.warn("No se pudo leer la edición en caché", error);
  }
}

async function update(day: string, key: string, cache?: Cache) {
  const checkedAt = Date.now();
  const { stories, failed, allFailed } = await refresh(snapshot.stories, day);
  if (failed.length)
    console.warn("Fuentes pendientes de actualización:", failed);
  if (!allFailed && selectNews(stories, day).featured.length >= 2) {
    snapshot = { day, partial: failed.length > 0, stories, checkedAt };
  } else {
    snapshot = { ...snapshot, checkedAt };
  }
  await cache?.put(
    key,
    Response.json(snapshot, { headers: { "Cache-Control": "max-age=604800" } }),
  );
}

export async function getNews(
  url: URL,
  context: RequestContext,
  publishedStories: PublishedStory[],
) {
  const day = limaDay();
  if (needsRefresh(day) && !refreshing) {
    const key = new URL("/_infobono/news-v1", url).href;
    const cache = await restore(key, day);
    if (needsRefresh(day) && !refreshing) {
      refreshing = true;
      context.waitUntil(
        update(day, key, cache)
          .catch((error) =>
            console.error("No se pudo actualizar la edición", error),
          )
          .finally(() => {
            refreshing = false;
          }),
      );
    }
  }
  const latestByUrl = new Map(
    snapshot.stories.map((story) => [story.url, story]),
  );
  const stories = publishedStories.map((story) => {
    const latest = latestByUrl.get(story.url);
    return !story.image && latest?.image ? { ...story, image: latest.image } : story;
  });
  const edition = selectNews(stories, day);
  if (edition.featured.length >= 2) return edition;
  const archive = selectNews(stories, stories[0]?.date ?? day);
  return {
    featured:
      archive.featured.length >= 2 ? archive.featured : stories.slice(0, 5),
    latest: archive.latest.length >= 2 ? archive.latest : stories.slice(0, 6),
  };
}
