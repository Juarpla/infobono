import { photoPublisher } from "./source-photo.mjs";
import { z } from "astro/zod";
import { pressReference } from "./press-sources.mjs";

export const publicationOrigin = "https://infobono.com";
export const publicationAudience = publicationOrigin + "/api/editorial";

const sources = {
  "cts-sector-privado": {
    shareCode: "e1",
    name: "CTS en el sector privado",
    agency: "Sunafil",
    category: "Trámites",
    urls: [
      "https://www.gob.pe/institucion/sunafil/noticias/1389485-sunafil-no-depositar-la-cts-es-una-infraccion-grave-que-se-sanciona-hasta-con-143-660-soles",
      "https://www.gob.pe/72288",
    ],
  },
  "gratificaciones-sector-privado": {
    shareCode: "e2",
    name: "Gratificaciones en el sector privado",
    agency: "MTPE",
    category: "Trámites",
    urls: [
      "https://www.gob.pe/institucion/sunafil/noticias/1069971-aprende-a-calcular-cuanto-te-corresponde-por-gratificacion-de-navidad",
      "https://www.gob.pe/institucion/mtpe/informes-publicaciones/7048998-boletin-informativo-laboral-n-163-gratificaciones-legales-en-el-regimen-laboral-privado-peruano",
    ],
  },
  "utilidades-sector-privado": {
    shareCode: "e3",
    name: "Pago de utilidades en el sector privado",
    agency: "MTPE",
    category: "Trámites",
    urls: [
      "https://www.gob.pe/institucion/mtpe/noticias/1379135-trabajas-tiempo-parcial-tambien-te-corresponde-pago-de-utilidades",
      "https://www.gob.pe/institucion/sunafil/noticias/1366244-empresas-podrian-recibir-hasta-143-660-soles-de-multa-por-no-pagar-utilidades",
    ],
  },
  "bonogas-vivienda": {
    shareCode: "e4",
    name: "BonoGas para viviendas",
    agency: "Minem",
    category: "Energía",
    urls: [
      "https://www.gob.pe/44184-programa-bonogas",
      "https://www.gob.pe/institucion/minem/pages/44228-acceder-al-programa-bonogas-para-viviendas",
    ],
  },
  "pension-65": {
    shareCode: "e5",
    name: "Pensión 65",
    agency: "Midis",
    category: "Dinero",
    urls: ["https://www.gob.pe/623"],
  },
  lactancia: {
    name: "Subsidio por lactancia",
    agency: "EsSalud",
    category: "Salud",
    urls: [
      "https://www.gob.pe/266",
      "https://www.gob.pe/es/50900-tipos-de-prestaciones-economicas-en-el-seguro-social-de-salud-del-peru-essalud",
    ],
  },
  sepelio: {
    name: "Prestación por sepelio",
    agency: "EsSalud",
    category: "Salud",
    urls: [
      "https://www.gob.pe/53199",
      "https://www.gob.pe/es/50900-tipos-de-prestaciones-economicas-en-el-seguro-social-de-salud-del-peru-essalud",
    ],
  },
  "solicitud-sisfoh": {
    name: "Empadronamiento del hogar",
    agency: "OFIS",
    category: "Trámites",
    urls: ["https://www.gob.pe/445", "https://www.gob.pe/81970"],
  },
  "techo-propio": {
    name: "Techo Propio",
    agency: "Fondo MIVIVIENDA",
    category: "Vivienda",
    urls: [
      "https://www.gob.pe/36922",
      "https://www.gob.pe/institucion/vivienda/noticias/1409416-ministerio-de-vivienda-actualiza-beneficios-para-la-adquisicion-de-viviendas-en-2026",
    ],
  },
  viudez: {
    name: "Pensión de viudez",
    agency: "ONP",
    category: "Dinero",
    urls: ["https://www.gob.pe/714"],
  },
};
export const guideTopics = Object.freeze(sources);
export const guideTopic = (id) =>
  Object.hasOwn(sources, id) ? sources[id] : undefined;

export function newsReference(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (url.origin !== "https://www.gob.pe") return pressReference(url);
  const match = url.pathname.match(
    /^\/institucion\/([a-z0-9-]{1,70})\/noticias\/(([1-9]\d{0,9})-[a-z0-9]+(?:-[a-z0-9]+)*)\/?$/,
  );
  if (!match || match[2].length > 220) return null;
  const [, agencyId, slug, id] = match;
  return {
    id,
    agencyId,
    url: url.origin + "/institucion/" + agencyId + "/noticias/" + slug,
    path: "/noticias/" + agencyId + "/" + slug + "/",
  };
}

export async function newsShareCode(id) {
  if (/^[1-9]\d{0,9}$/.test(id)) return Number(id).toString(36);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
  const hex = Array.from(new Uint8Array(digest).slice(0, 6), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return "m" + BigInt("0x" + hex).toString(36).padStart(10, "0");
}

const sentence = (max) =>
  z
    .string()
    .trim()
    .min(12)
    .max(max)
    .refine((s) => !/[<>]|https?:\/\//i.test(s), "Usa texto plano.");
const sections = z
  .array(
    z.object({
      heading: sentence(130),
      paragraphs: z.array(sentence(1250)).min(1).max(4),
    }),
  )
  .min(5)
  .max(12);

export const newsDraft = z.object({
  headline: sentence(145),
  intro: sentence(700),
  details: sentence(1000),
  sections,
});
export const guideDraft = z.object({
  title: sentence(145),
  who: sentence(1000),
  steps: z.array(sentence(650)).min(3).max(8),
  sections,
});

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const utc = Date.parse(value);
    return (
      Number.isFinite(utc) && new Date(utc).toISOString().slice(0, 10) === value
    );
  });
export const newsSubmission = newsDraft.extend({
  recovery: z.boolean().optional(),
  source: z.string().refine((value) => newsReference(value)?.url === value),
  agency: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .refine((value) => !/[<>]/.test(value)),
  date,
  sourceTitle: sentence(400),
  image: z.string(),
}).refine(({ source, image }) => {
  if (!image) return true;
  const ref = newsReference(source);
  return ref && photoPublisher(image) === (ref.url.startsWith("https://www.gob.pe/") ? "gob" : ref.agencyId);
}, { path: ["image"], message: "La imagen no corresponde al medio de la noticia." });
export const guideSubmission = guideDraft.extend({
  id: z.string().refine((value) => Boolean(guideTopic(value))),
  previousReview: date.nullable(),
});

export function bodyParagraphs(draft) {
  return [
    ...("intro" in draft
      ? [draft.intro, draft.details]
      : [draft.who, ...draft.steps]),
    ...draft.sections.flatMap(({ paragraphs }) => paragraphs),
  ];
}

export function wordCount(draft) {
  return (
    bodyParagraphs(draft)
      .join(" ")
      .match(/\p{L}[\p{L}\p{M}]*(?:[-’']\p{L}[\p{L}\p{M}]*)*/gu)?.length ?? 0
  );
}

export function meetsEditorialLength(draft) {
  const words = wordCount(draft);
  return words >= 1000 && words <= 1600;
}
