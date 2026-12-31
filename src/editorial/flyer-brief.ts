import { sourcePhoto } from "./source-photo.mjs";
import { excerpts, sectionFacts, type NewsSlide } from "./infographics.ts";
import { guideFlyer, newsFlyer, type Flyer, type MediaKind } from "./flyer-content.ts";

export type NewsFlyerSource = Parameters<typeof newsFlyer>[1];
export type GuideFlyerSource = Parameters<typeof guideFlyer>[1];

const topicPatterns = {
  context: /anuncio|alcance|contexto|qué|por qué|dónde|quién/i,
  eligibility: /qui[eé]n|beneficiari|requisit|condici[oó]n|padr[oó]n|apli|resid|hogar/i,
  details: /fecha|plazo|consulta|paso|evita|revis|error|document|compr[oó]b|antes|siguiente/i,
} as const;

function options(flyer: Flyer, sections: NewsFlyerSource["sections"]) {
  const used = new Set(flyer.slides.flatMap((slide) =>
    "facts" in slide ? slide.facts.map(({ text }) => text) : "context" in slide ? [slide.context] : [],
  ));
  const extra = sectionFacts(sections, used).filter(({ label, text }) => !label.endsWith("…") && !text.endsWith("…"));
  return flyer.slides.map((slide, index) => {
    const alternatives: NewsSlide[] = [slide];
    if (slide.kind === "cover") {
      alternatives.push({ ...slide, coverMode: flyer.type === "Guía" ? "title-first" : "image-first" });
    } else if ((slide.kind === "context" || slide.kind === "eligibility" || slide.kind === "details") && !slide.keepFacts) {
      const pattern = topicPatterns[slide.kind];
      const matching = extra.filter(({ label }) => pattern.test(label));
      const facts = (slide.kind === "eligibility" ? matching : [...matching, ...extra.filter(({ label }) => !pattern.test(label))]).slice(0, 4);
      for (const fact of facts) {
        const primary = slide.facts[0];
        const isDetails = slide.kind === "details";
        alternatives.push({
          ...slide,
          facts: isDetails ? [fact, primary] : [primary, fact],
        });
      }
    }
    return alternatives.map((candidate, variant) => ({
      id: `${index + 1}${String.fromCharCode(97 + variant)}`,
      slide: candidate,
    }));
  });
}

function refinements(groups: ReturnType<typeof options>, source: NewsFlyerSource | GuideFlyerSource) {
  return groups.map((group, index) => {
    const base = group[0].slide;
    const extra: NewsSlide[] = [];
    if (base.kind === "cover" && base.facts.length) {
      extra.push({ ...base, facts: [] });
      extra.push({ ...base, facts: [], coverMode: "image-first" });
    }
    if (base.kind === "steps" && !base.keepFacts && base.facts.length >= 2) {
      for (const omit of base.facts.keys()) {
        const facts = base.facts.filter((_, position) => omit !== position)
          .map((fact, position) => ({ ...fact, label: /^Paso \d+$/.test(fact.label) ? "Paso " + (position + 1) : fact.label }));
        extra.push({ ...base, facts });
      }
    }
    if (base.kind === "steps" && !base.keepFacts && "steps" in source) {
      const facts = base.facts.map((fact, index) => {
        const action = excerpts(source.steps[index] ?? "").find((line) =>
          /^(?:consulta|verifica|confirma|revisa|acude|pregunta|solicita|presenta|conserva|guarda|ingresa|contacta|comprueba|registra|pide|busca|prepara|envía)\b/i.test(line) && line.length <= 155,
        );
        return action ? { ...fact, text: action } : fact;
      });
      extra.push({ ...base, facts });
    }
    if ((base.kind === "eligibility" || base.kind === "details" || base.kind === "context") && !base.keepFacts) {
      const unique = new Map<string, (typeof base.facts)[number]>();
      for (const { slide } of group) {
        if ("facts" in slide) for (const fact of slide.facts) unique.set(fact.text, fact);
      }
      unique.forEach((fact) => {
        const alwaysKeepAudience = base.kind === "eligibility" && /beneficiarios/i.test(base.facts[0]?.label ?? "");
        if (!alwaysKeepAudience || fact.text === base.facts[0]?.text)
          extra.push({ ...base, facts: [fact] });
      });
      if (base.kind === "details") {
        for (const fact of sectionFacts(source.sections, new Set(unique.keys())).filter(({ label, text }) =>
          !label.endsWith("…") && !text.endsWith("…"),
        ).slice(0, 3)) extra.push({ ...base, facts: [fact] });
      }
    }
    const existing = new Set(group.map(({ slide }) => JSON.stringify(slide)));
    return [...group, ...extra.filter((slide) => {
      const key = JSON.stringify(slide);
      if (existing.has(key)) return false;
      existing.add(key);
      return true;
    }).map((slide, offset) => ({
      id: String(index + 1) + String.fromCharCode(97 + group.length + offset),
      slide,
    }))];
  });
}

export async function buildFlyerBrief(kind: "n", code: string, source: NewsFlyerSource): Promise<FlyerBrief>;
export async function buildFlyerBrief(kind: "g", code: string, source: GuideFlyerSource): Promise<FlyerBrief>;
export async function buildFlyerBrief(kind: MediaKind, code: string, source: NewsFlyerSource | GuideFlyerSource): Promise<FlyerBrief> {
  const flyer = kind === "n" ? newsFlyer(code, source as NewsFlyerSource) : guideFlyer(code, source as GuideFlyerSource);
  const groups = options(flyer, source.sections);
  const serialized = JSON.stringify([flyer, groups]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(serialized));
  const priorRevision = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  // Recover photos missing from older D1 rows without invalidating approved slide selections.
  if (kind === "n" && !flyer.photo) flyer.photo = sourcePhoto(code, "");
  return { flyer, groups: refinements(groups, source), revision: priorRevision + ":lectura-1", priorRevision };
}

export type FlyerBrief = { flyer: Flyer; groups: ReturnType<typeof options>; revision: string; priorRevision: string };

export function applyFlyerSelection(brief: FlyerBrief, input: unknown): Flyer {
  if (!Array.isArray(input) || input.length !== 4 || input.some((id) => typeof id !== "string"))
    throw new Error("Se necesitan cuatro identificadores de lámina.");

  const chosen = brief.groups.map((group, index) => group.find(({ id }) => id === input[index]));
  if (chosen.some((item) => item === undefined))
    throw new Error("Cada identificador debe pertenecer a su posición y formato.");
  if (chosen.every((item, index) => item?.id === brief.groups[index][0].id))
    throw new Error("Elige al menos una variante disponible que mejore la serie.");

  const slides = chosen.map((item) => item!.slide);
  const firstUse = new Map<string, number>();
  for (const [index, slide] of slides.entries()) {
    if (slide.kind === "cover" || slide.kind === "highlight" || !("facts" in slide)) continue;
    for (const fact of slide.facts) {
      const previous = firstUse.get(fact.text);
      const untouched = previous !== undefined &&
        chosen[previous]?.id === brief.groups[previous][0].id &&
        chosen[index]?.id === brief.groups[index][0].id;
      if (previous !== undefined && previous !== index && !untouched)
        throw new Error("Evita repetir el mismo dato en láminas de apoyo.");
      firstUse.set(fact.text, index);
    }
  }
  return { ...brief.flyer, slides };
}
