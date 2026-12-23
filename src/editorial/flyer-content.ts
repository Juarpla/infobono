import { labelDate } from "../feed.ts";
import { siteUrl } from "../seo.ts";
import { guideSlides, newsSlides, type NewsSlide } from "./infographics.ts";
import { infographicInstitution, institutionLabel, nameInstitutions } from "./institutions.mjs";

export type MediaKind = "n" | "g";
type NewsContent = Parameters<typeof newsSlides>[0] & { date: string; agency: string; image?: string };
type GuideContent = Parameters<typeof guideSlides>[0] & { reviewed: string; agency: string; category: string };

export const flyerThemes = {
  coast: { dark: "#123754", bright: "#a9e6ec", light: "#e8f3f5", art: "pesca" },
  relief: { dark: "#42321f", bright: "#ffd387", light: "#f6eddb", art: "emergencia" },
  study: { dark: "#3c2d60", bright: "#e0cf9f", light: "#f0ebfa", art: "educacion" },
  work: { dark: "#242c42", bright: "#ffcbb7", light: "#ecedf5", art: "trabajo" },
  home: { dark: "#652d3d", bright: "#fbcfaf", light: "#f9ebe4", art: "vivienda" },
  care: { dark: "#14504f", bright: "#bce5d7", light: "#e7f4ee", art: "salud" },
  energy: { dark: "#4c371a", bright: "#ffdb7d", light: "#f9efce", art: "comunidad" },
  community: { dark: "#153d31", bright: "#d5eaa9", light: "#edf3e5", art: "comunidad" },
} as const;

function themeFor(topic: string) {
  if (/pescador|pesca artesanal/i.test(topic)) return flyerThemes.coast;
  if (/educación|beca|pronabec|estudiant|universidad/i.test(topic)) return flyerThemes.study;
  if (/energía|electricidad|gas\b|fise|combustible/i.test(topic)) return flyerThemes.energy;
  if (/alquiler|arrendamiento|vivienda|mivivienda|techo propio/i.test(topic)) return flyerThemes.home;
  if (/el niño|damnificad|emergencia|lluvias?|huaico/i.test(topic)) return flyerThemes.relief;
  if (/\b(?:cts|onp|mtpe)\b|gratificaci|utilidades|laboral|pensi[oó]n|pensionis|sunafil/i.test(topic)) return flyerThemes.work;
  if (/salud|lactancia|essalud|sepelio|enfermedad/i.test(topic)) return flyerThemes.care;
  return flyerThemes.community;
}

function shareLink(kind: MediaKind, code: string) {
  if (!/^[a-z0-9]{1,12}$/.test(code)) throw new Error("Código corto inválido.");
  const sharePath = `/${kind}/${code}`;
  const link = new URL(sharePath, siteUrl);
  return { sharePath, link: link.host + link.pathname };
}

export function newsFlyer(code: string, news: NewsContent) {
  const theme = themeFor(news.headline + " " + news.agency);
  return {
    ...shareLink("n", code),
    type: "Noticia" as const,
    title: news.headline,
    date: labelDate(news.date),
    summary: news.intro,
    source: news.agency,
    theme,
    image: `/media/${theme.art}.webp`,
    photo: news.image ?? "",
    slides: newsSlides(news),
  };
}

export function guideFlyer(code: string, guide: GuideContent) {
  const theme = themeFor(guide.name + " " + guide.category + " " + guide.agency);
  return {
    ...shareLink("g", code),
    type: "Guía" as const,
    title: guide.name,
    date: labelDate(guide.reviewed),
    summary: guide.title,
    source: guide.agency,
    theme,
    image: `/media/${theme.art}.webp`,
    photo: "",
    slides: guideSlides(guide),
  };
}

export type Flyer = (ReturnType<typeof newsFlyer> | ReturnType<typeof guideFlyer>) & {
  photoIllustrative?: boolean;
  institution?: ReturnType<typeof infographicInstitution>;
};

export function presentSlide(slide: NewsSlide): NewsSlide {
  const title = slide.title === "Cómo avanzar paso a paso" ? "Pasos a seguir" : slide.title;
  const heading = { label: nameInstitutions(slide.label), title: nameInstitutions(title) };
  const nameFact = <T extends { label: string; text: string }>(fact: T): T => ({
    ...fact,
    label: nameInstitutions(fact.label),
    text: nameInstitutions(fact.text, true),
  });
  if ("facts" in slide) return { ...slide, ...heading, facts: slide.facts.map(nameFact) };
  if (slide.kind === "schedule") return {
    ...slide, ...heading, caption: nameInstitutions(slide.caption),
    events: [nameFact(slide.events[0]), nameFact(slide.events[1])],
  };
  if (slide.kind === "comparison") return {
    ...slide, ...heading, items: [nameFact(slide.items[0]), nameFact(slide.items[1])],
  };
  if (slide.kind === "highlight") return { ...slide, ...heading, context: nameInstitutions(slide.context, true) };
  return { ...slide, ...heading };
}

export function presentFlyer(flyer: Flyer): Flyer {
  return {
    ...flyer,
    institution: infographicInstitution(flyer.source, flyer.title),
    source: institutionLabel(flyer.source),
    title: nameInstitutions(flyer.title),
    summary: nameInstitutions(flyer.summary, true),
    slides: flyer.slides.map(presentSlide),
  };
}

export function editorialCover(flyer: Flyer): Flyer {
  if (flyer.sharePath === "/n/vw8d")
    return { ...flyer, photo: "", image: "/media/onp-calendario.webp" };
  return flyer;
}
