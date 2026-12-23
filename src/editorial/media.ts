import type { APIContext } from "astro";
import { getArticle, getGuide, getShareTarget } from "./database";
import { buildFlyerBrief } from "./flyer-brief";
import { publishedCover, storedFlyer } from "./flyer-store";
import { presentFlyer, type MediaKind } from "./flyer-content";

export type { Flyer } from "./flyer-content";
export const closingFlyer = "/media/infobono-cierre.png?v=lectura";

export async function getFlyer(context: Pick<APIContext, "url" | "locals">, kind: MediaKind, code: string) {
  if (!/^[a-z0-9]{1,12}$/.test(code)) return null;
  const path = await getShareTarget(context, kind, code);
  if (!path) return null;

  if (kind === "n") {
    const news = await getArticle(context, path);
    return news ? presentFlyer(await publishedCover(await storedFlyer(await buildFlyerBrief("n", code, news)))) : null;
  }
  const guide = await getGuide(context, path.split("/")[2]);
  return guide ? presentFlyer(await storedFlyer(await buildFlyerBrief("g", code, guide))) : null;
}
