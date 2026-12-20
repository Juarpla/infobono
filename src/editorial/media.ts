import type { APIContext } from "astro";
import { labelDate } from "../feed";
import { siteUrl } from "../seo";
import { getArticle, getGuide, getShareTarget } from "./database";
import { newsSlides } from "./infographics";

type Context = Pick<APIContext, "url" | "locals">;
export type MediaKind = "n" | "g";
export const closingFlyer = "/media/infobono-cierre.png";

const sentences = new Intl.Segmenter("es", { granularity: "sentence" });
function summaryOf(text: string, limit: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  let result = "";
  for (const { segment } of sentences.segment(clean)) {
    const next = (result + " " + segment).trim();
    if (next.length > limit) break;
    result = next;
  }
  return result.length >= 42
    ? result
    : clean.slice(0, limit).replace(/\s+\S*$/, "").replace(/[,;:]$/, "") + "…";
}

function illustration(topic: string) {
  if (/pescador|pesca artesanal/i.test(topic)) return "/media/pesca.webp";
  if (/el niño|damnificad|emergencia|lluvias?|huaico/i.test(topic))
    return "/media/emergencia.webp";
  if (/educación|beca|pronabec|estudiant|universidad/i.test(topic))
    return "/media/educacion.webp";
  if (/\bcts\b|gratificaci|utilidades|laboral|\bpensi[oó]n|pensionis|\bonp\b|sunafil|\bmtpe\b/i.test(topic))
    return "/media/trabajo.webp";
  return "/media/comunidad.webp";
}

export async function getFlyer(context: Context, kind: MediaKind, code: string) {
  if (!/^[a-z0-9]{1,12}$/.test(code)) return null;
  const path = await getShareTarget(context, kind, code);
  if (!path) return null;

  const sharePath = `/${kind}/${code}`;
  const link = new URL(sharePath, siteUrl);
  const common = { sharePath, link: link.host + link.pathname };
  if (kind === "n") {
    const news = await getArticle(context, path);
    if (!news) return null;
    return {
      ...common,
      type: "Noticia",
      title: news.headline,
      date: labelDate(news.date),
      summary: summaryOf(news.intro, 212),
      detail: summaryOf(news.details, 156),
      source: news.agency,
      image: illustration(news.agency + " " + news.headline),
      slides: newsSlides(news),
    };
  }

  const guide = await getGuide(context, path.split("/")[2]);
  if (!guide) return null;
  return {
    ...common,
    type: "Guía",
    title: guide.name,
    date: labelDate(guide.reviewed),
    summary: summaryOf(guide.title.replace(/([^.!?])$/, "$1."), 212),
    detail: summaryOf(guide.who, 156),
    source: guide.agency,
    image: illustration(guide.category + " " + guide.agency + " " + guide.name),
    slides: [],
  };
}

export type Flyer = NonNullable<Awaited<ReturnType<typeof getFlyer>>>;
