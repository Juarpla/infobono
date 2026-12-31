import { fenPreventive, newsHeadline, newsIntro } from "./fen-relief.mjs";
import { labelDate } from "../feed.ts";
import { siteUrl } from "../seo.ts";
import { guideSlides, newsSlides, type NewsSlide } from "./infographics.ts";
import { infographicInstitution, institutionLabel, nameInstitutions, shortInstitutionLabel } from "./institutions.mjs";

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
  const title = newsHeadline(code, news.headline);
  const theme = code === fenPreventive.code ? flyerThemes.relief : themeFor(title + " " + news.agency);
  return {
    ...shareLink("n", code),
    type: "Noticia" as const,
    title,
    date: labelDate(news.date),
    summary: newsIntro(code, news.intro),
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
  sourceShort?: string;
  photoIllustrative?: boolean;
  institution?: ReturnType<typeof infographicInstitution>;
  stepArtwork?: string;
};

const coverCopy: Record<string, { title: string; note: string }> = {
  "/n/vw8d": { title: "ONP reprograma el pago al 18 de diciembre", note: "Para pensionistas del Decreto Ley 18846." },
  "/n/vvx6": { title: "Beca Bicentenario: acepta hasta el 21 de diciembre", note: "Convocatoria extraordinaria 2026 para posgrados en el extranjero." },
  "/n/vx2b": { title: "Más de 18 mil pescadores cobraron el bono", note: "El primer pago fue de S/750 el 15 de diciembre." },
  "/n/vwqe": { title: "S/20 millones para bonos de alquiler", note: "Para hogares que perdieron su vivienda por desastres." },
  "/n/vu54": { title: "Becas en Chile hasta el 8 de enero", note: "Para escolares peruanos de quinto de secundaria entre los cuatro mejores promedios de su colegio." },
  "/n/vm1h": { title: "Bono de S/200 para pensionistas", note: "Pago único autorizado para pensionistas elegibles del Sistema Nacional de Pensiones." },
};

export function presentSlide(slide: NewsSlide, sharePath?: string): NewsSlide {
  const copy = slide.kind === "cover" && sharePath ? coverCopy[sharePath] : undefined;
  if (copy && slide.kind === "cover") return {
    ...slide, title: copy.title,
    facts: slide.facts.length ? [{ label: "Qué pasó", text: copy.note, icon: "news" }] : [],
  };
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
    sourceShort: shortInstitutionLabel(flyer.source),
    title: nameInstitutions(flyer.title),
    summary: nameInstitutions(flyer.summary, true),
    slides: flyer.slides.map((slide) => presentSlide(slide, flyer.sharePath)),
  };
}

export function editorialCover(flyer: Flyer): Flyer {
  // An explicit editorial choice supersedes the old illustration stored in D1.
  if (flyer.sharePath === "/n/" + fenPreventive.code && flyer.photo)
    return { ...flyer, photoIllustrative: false };
  if (flyer.sharePath === "/n/vyot")
    return {
      ...flyer,
      image: "/media/onp-pensiones-2027.webp",
      stepArtwork: "/media/onp-consulta-2027.webp",
    };
  if (flyer.sharePath === "/n/vw8d")
    return { ...flyer, photo: "", image: "/media/onp-calendario.webp" };
  return flyer;
}
