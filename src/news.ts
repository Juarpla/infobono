/// <reference types="node" />
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import backup from "./news-backup.json";
import { limaDay, refresh, selectNews } from "./feed";

const folder = join(process.cwd(), ".cache");
const path = join(folder, "news.json");
let snapshot = { ...backup, partial: false };
let pending: Promise<void> | undefined;
let retryAfter = 0;

async function restoreSnapshot() {
  try {
    const saved = JSON.parse(await readFile(path, "utf8"));
    if (
      saved.day >= backup.day &&
      saved.day <= limaDay() &&
      Array.isArray(saved.stories) &&
      selectNews(saved.stories, saved.day).featured.length >= 2
    )
      snapshot = saved;
  } catch {
    /* The bundled edition covers first startup and unreadable cache files. */
  }
}
const restored = restoreSnapshot();

async function update() {
  await restored;
  const day = limaDay();
  if ((snapshot.day === day && !snapshot.partial) || Date.now() < retryAfter)
    return;
  retryAfter = Date.now() + 3600000;
  const { stories, failed, allFailed } = await refresh(snapshot.stories, day);
  if (failed.length)
    console.warn("Fuentes pendientes de actualización:", failed);
  if (selectNews(stories, day).featured.length < 2 || allFailed) return;
  snapshot = { day, partial: failed.length > 0, stories };
  if (!snapshot.partial) retryAfter = 0;
  const temporary = join(folder, randomUUID() + ".tmp");
  await mkdir(folder, { recursive: true });
  await writeFile(temporary, JSON.stringify(snapshot));
  await rename(temporary, path);
}
function check() {
  pending ??= update()
    .catch((error) => console.error("No se pudo actualizar la edición", error))
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
// Keep active servers current across midnight in Lima. A cold start checks immediately.
const timer = setInterval(check, 15 * 60 * 1000);
timer.unref();
if (import.meta.hot) import.meta.hot.dispose(() => clearInterval(timer));

export async function getNews() {
  await restored;
  void check();
  const day = limaDay();
  const edition = selectNews(snapshot.stories, day);
  if (day === snapshot.day || edition.featured.length >= 2) return edition;
  return selectNews(snapshot.stories, snapshot.day);
}
