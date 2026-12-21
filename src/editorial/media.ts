import type { APIContext } from "astro";
import { getArticle, getGuide, getShareTarget } from "./database";
import { guideFlyer, newsFlyer, type MediaKind } from "./flyer-content";

export type { Flyer } from "./flyer-content";
export const closingFlyer = "/media/infobono-cierre.png?v=lima";

export async function getFlyer(context: Pick<APIContext, "url" | "locals">, kind: MediaKind, code: string) {
  if (!/^[a-z0-9]{1,12}$/.test(code)) return null;
  const path = await getShareTarget(context, kind, code);
  if (!path) return null;

  if (kind === "n") {
    const news = await getArticle(context, path);
    return news ? newsFlyer(code, news) : null;
  }
  const guide = await getGuide(context, path.split("/")[2]);
  return guide ? guideFlyer(code, guide) : null;
}
