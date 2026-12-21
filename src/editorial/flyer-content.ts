import { labelDate } from "../feed.ts";
import { siteUrl } from "../seo.ts";
import { guideSlides, newsSlides } from "./infographics.ts";

export type MediaKind = "n" | "g";
type NewsContent = Parameters<typeof newsSlides>[0] & { date: string; agency: string };
type GuideContent = Parameters<typeof guideSlides>[0] & { reviewed: string; agency: string; category: string };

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

function shareLink(kind: MediaKind, code: string) {
  if (!/^[a-z0-9]{1,12}$/.test(code)) throw new Error("Código corto inválido.");
  const sharePath = `/${kind}/${code}`;
  const link = new URL(sharePath, siteUrl);
  return { sharePath, link: link.host + link.pathname };
}

export function newsFlyer(code: string, news: NewsContent) {
  return {
    ...shareLink("n", code),
    type: "Noticia" as const,
    title: news.headline,
    date: labelDate(news.date),
    summary: news.intro,
    source: news.agency,
    image: illustration(news.agency + " " + news.headline),
    slides: newsSlides(news),
  };
}

export function guideFlyer(code: string, guide: GuideContent) {
  return {
    ...shareLink("g", code),
    type: "Guía" as const,
    title: guide.name,
    date: labelDate(guide.reviewed),
    summary: guide.title,
    source: guide.agency,
    image: illustration(guide.category + " " + guide.agency + " " + guide.name),
    slides: guideSlides(guide),
  };
}

export type Flyer = ReturnType<typeof newsFlyer> | ReturnType<typeof guideFlyer>;
