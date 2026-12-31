import { load } from "cheerio";

export const agencies = {
  midis: "Midis",
  juntos: "Juntos",
  vivienda: "Vivienda",
  pronabec: "Pronabec",
  pension65: "Pensión 65",
  onp: "ONP",
  contigo: "Contigo",
  minem: "Minem",
};
export type Story = {
  agency: string;
  date: string;
  title: string;
  url: string;
  image: string;
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export const limaDay = (time = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(time);
export const labelDate = (day: string) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Lima",
  });

export async function readAgency(org: string, agency: string, page = 1) {
  const response = await fetch(
    "https://www.gob.pe/institucion/" + org + "/noticias" + (page > 1 ? "?sheet=" + page : ""),
    { signal: AbortSignal.timeout(8000) },
  );
  if (!response.ok) throw Error(String(response.status));
  const $ = load(await response.text());
  const stories = new Map<string, Story>();
  $("li h3 a[href]").each((_, node) => {
    const item = $(node).closest("li");
    const path = $(node).attr("href")!;
    const date = item.find("time").attr("datetime")?.slice(0, 10);
    const image = item.find("img").attr("src");
    const title = $(node).text().replace(/\s+/g, " ").trim();
    if (
      !path.startsWith("/institucion/" + org + "/noticias/") ||
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !title
    )
      return;
    stories.set(path, {
      agency,
      date,
      title,
      url: "https://www.gob.pe" + path,
      image: image?.startsWith("https://cdn.www.gob.pe/") ? image : "",
    });
  });
  if (!stories.size) throw Error("Sin notas reconocibles");
  return [...stories.values()];
}

export async function refresh(previous: Story[], today: string) {
  const sources = Object.keys(agencies) as (keyof typeof agencies)[];
  const results = await Promise.allSettled(
    sources.map((id) => readAgency(id, agencies[id])),
  );
  const failed = sources.filter((_, i) => results[i].status === "rejected");
  const pool = new Map(previous.map((s) => [s.url, s]));
  for (const result of results) {
    if (result.status === "fulfilled")
      for (const story of result.value) pool.set(story.url, story);
  }
  const stories = [...pool.values()].filter(
    (s) => age(s, today) >= 0 && age(s, today) <= 45 && topic(s),
  );
  return { stories, failed, allFailed: failed.length === sources.length };
}
function age(s: Story, today: string) {
  return (Date.parse(today) - Date.parse(s.date)) / 86400000;
}

function topic(story: Story) {
  const t = normalize(story.title);
  if (
    /\b(historias|simulacro|ceremonia|homenaje|aniversario|concurso de cuentos|vidas que nos inspiran)\b/.test(
      t,
    )
  )
    return;
  if (/\b(cts|gratificaciones?|aguinaldos?|utilidades)\b/.test(t))
    return "Derechos laborales";
  if (/\bfonavi\b/.test(t) && /pago|cobr|reintegro|devolucion/.test(t))
    return "Fonavi";
  if (/\b(fose|bonogas|fise|tarifa social)\b/.test(t)) return "Energía";
  if (/juntos/.test(t) && /abono|bono|pago|afiliacion|cobr/.test(t))
    return "Juntos";
  if (/techo propio|bono familiar habitacional|mivivienda/.test(t))
    return "Vivienda";
  if (
    /arrendamiento|bono[s]? (de alquiler|en sapillica)|bono[s]?.*damnificad/.test(
      t,
    )
  )
    return "Alquiler";
  if (/vale[s]? (de descuento|fise)|bonogas|bono gas/.test(t)) return "Energía";
  if (
    /beca|pronabec/.test(t) &&
    /postul|inscri|convocatoria|ganadores|resultados|plazo|vacantes|seleccionad/.test(
      t,
    )
  )
    return "Becas";
  if (/\b(fen|el nino)\b/.test(t) && /\b(bonos?|subsidios?)\b/.test(t))
    return "Bonos por El Niño";
  if (/pension 65/.test(t) && /subvencion|bono|pago|cobr|afiliaci/.test(t))
    return "Pensión 65";
  if (/contigo/.test(t) && /subvencion|pago|cobr/.test(t)) return "Contigo";
  if (/bonos? (extraordinario|de s |por |para )|subsidio economico/.test(t))
    return "Bonos";
  if (
    story.agency === "ONP" &&
    /pago|cobr|pension a domicilio|cronograma/.test(t)
  )
    return "Pensiones";
}

export function selectNews<T extends Story>(stories: T[], today: string) {
  const groups = new Map<string, Set<string>>();
  const candidates = stories.flatMap((story) => {
    const days = age(story, today);
    const key = topic(story);
    if (!key || days < 0 || days > 45) return [];
    const title = normalize(story.title);
    if (days <= 7) {
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key)!.add(story.agency);
    }
    const action =
      /adelanta|nueva fecha|plazo|cronograma|postula|inscrip|acceder|conoce|convocatoria|pueden cobrar/.test(
        title,
      );
    return [{ story, key, title, days, action }];
  });
  const ranked = candidates
    .map((c) => ({
      ...c,
      score:
        -c.days * 2 +
        (c.action ? 5 : 0) +
        Math.min(8, Math.max(0, (groups.get(c.key)?.size ?? 0) - 1) * 4),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.days - b.days ||
        a.story.url.localeCompare(b.story.url),
    );
  const unique = ranked.filter(
    (c, i) => ranked.findIndex((x) => x.title === c.title) === i,
  );
  const eligible = unique.filter(
    (c) =>
      c.days <= 14 &&
      !(
        c.days > 0 &&
        /\b(hoy|manana|ayer|este (lunes|martes|miercoles|jueves|viernes|sabado|domingo))\b/.test(
          c.title,
        )
      ),
  );
  // The Midis announcement covers upcoming payments. Keep it visible until
  // a newer FEN bulletin replaces it or the regular 14-day window expires.
  const fen = eligible
    .filter((c) => c.key === "Bonos por El Niño")
    .sort((a, b) => a.days - b.days)[0];
  const featured: T[] = fen ? [fen.story] : [];
  const topics = new Set(fen ? [fen.key] : []);
  for (const c of eligible) {
    if (topics.has(c.key)) continue;
    featured.push(c.story);
    topics.add(c.key);
    if (featured.length === 5) break;
  }
  for (const c of eligible) {
    if (featured.length >= 2) break;
    if (!featured.includes(c.story)) featured.push(c.story);
  }
  const latest = unique
    .sort((a, b) => a.days - b.days)
    .slice(0, 6)
    .map((c) => c.story);
  if (fen && !latest.includes(fen.story)) latest[latest.length - 1] = fen.story;
  return { featured, latest };
}
