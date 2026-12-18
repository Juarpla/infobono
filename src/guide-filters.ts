import districtNames from "./district-names.json";
import type { GuideSummary } from "./editorial/database";

export const categories = [
  "Dinero",
  "Educación",
  "Vivienda",
  "Alquiler",
  "Alimentación",
  "Energía",
  "Salud",
  "Trámites",
] as const;

export const civilStatuses = [
  "Soltero/a",
  "Casado/a",
  "Conviviente",
  "Divorciado/a",
  "Viudo/a",
  "Separado/a",
] as const;

export type GuideFilters = {
  age?: number;
  civil: string;
  district: string;
  category: string;
  query: string;
};

export function districtName(code: string): string {
  return (districtNames as Record<string, string>)[code] ?? "";
}

export function readGuideFilters(params: URLSearchParams): GuideFilters {
  const age = params.get("age") ?? "";
  const civil = params.get("civil") ?? "";
  const district = params.get("district") ?? "";
  const category = params.get("categoria") ?? "";
  return {
    age: /^\d{1,3}$/.test(age) && Number(age) <= 120 ? Number(age) : undefined,
    civil: civilStatuses.find((item) => item === civil) ?? "",
    district:
      /^\d{6}$/.test(district) && districtName(district) ? district : "",
    category: categories.find((item) => item === category) ?? "",
    query: (params.get("q") ?? "").trim().slice(0, 100),
  };
}

export function guideListUrl(filters: Partial<GuideFilters> = {}, page = 1) {
  const params = new URLSearchParams();
  if (filters.age !== undefined) params.set("age", String(filters.age));
  if (filters.civil) params.set("civil", filters.civil);
  if (filters.district) params.set("district", filters.district);
  if (filters.category) params.set("categoria", filters.category);
  if (filters.query) params.set("q", filters.query);
  if (page > 1) params.set("pagina", String(page));
  return "/guias/" + (params.size ? "?" + params : "");
}

const housing = ["techo-propio", "renta-joven", "construir", "buen-pagador"];
function matchesProfile(id: string, { age, civil }: GuideFilters) {
  if (id === "viudez" && civil) return civil === "Viudo/a";
  if (age === undefined) return true;
  if (id === "fen-preventivo") return age >= 18;
  if (id === "pension-65") return age >= 65;
  if (id === "renta-joven" && age > 40) return false;
  return age >= 18 || ![...housing, "solicitud-sisfoh"].includes(id);
}

function priority(id: string, { age, civil, district }: GuideFilters) {
  if (id === "emergencia" && district === "200208") return 10;
  if (id === "viudez" && civil === "Viudo/a") return 9;
  if (id === "pension-65" && age !== undefined && age >= 65) return 9;
  if (age !== undefined) {
    if (id === "beca-18" && age >= 14 && age < 22) return 8;
    if (id === "vaso-de-leche" && age <= 6) return 8;
    if (id === "cuna-mas" && age <= 2) return 8;
    if (id === "renta-joven") return 7;
    if (id === "sis-gratuito") return 6;
    if (id === "permanencia" && age >= 17 && age <= 25) return 5;
    if (id === "orfandad" && age < 18) return 5;
    if (id === "sis-todos") return 2;
  }
  if (housing.includes(id) && ["Casado/a", "Conviviente"].includes(civil))
    return 6;
  if (district && ["comedores", "vaso-de-leche"].includes(id)) return 4;
  if (district && id === "solicitud-sisfoh") return 3;
  return 0;
}

const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");

export function filterGuides(guides: GuideSummary[], filters: GuideFilters) {
  const { category, query } = filters;
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return guides
    .filter((guide) => {
      if (category && guide.category !== category) return false;
      if (!matchesProfile(guide.id, filters)) return false;
      const text = normalize(
        [guide.name, guide.category, guide.agency, guide.title, guide.who].join(
          " ",
        ),
      );
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => priority(b.id, filters) - priority(a.id, filters));
}
