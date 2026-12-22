import { load } from "cheerio";
import { agencies, readAgency } from "../../src/feed.ts";
import { newsReference } from "../../src/editorial/publication.mjs";
import { firstNewsDay } from "../../src/editorial/news-window.mjs";
import { discoverPress } from "./press.mjs";

const officialAgencies = {
  ...agencies,
  mef: "MEF",
  sunafil: "Sunafil",
  mtpe: "MTPE",
  servir: "Servir",
  bn: "Banco de la Nación",
  essalud: "EsSalud",
  osinergmin: "Osinergmin",
  sunass: "Sunass",
  llamkasunperu: "Llamkasun Perú",
  midagri: "MIDAGRI",
  produce: "Produce",
  "regionpiura-dra": "Dirección Regional de Agricultura de Piura",
};
const plain = (value) => value.replace(/\s+/gu, " ").trim();
export const normalize = (value) =>
  plain(value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());

async function loadOfficial(url) {
  const parsed = new URL(url);
  if (
    parsed.origin !== "https://www.gob.pe" ||
    parsed.username ||
    parsed.password
  ) {
    throw new Error("La fuente debe estar en Gob.pe.");
  }
  const response = await fetch(parsed, {
    redirect: "error",
    signal: AbortSignal.timeout(13000),
  });
  if (!response.ok)
    throw new Error(`Gob.pe respondió HTTP ${response.status}.`);
  return load(await response.text());
}

export async function readOfficial(url) {
  const $ = await loadOfficial(url);
  const blocks = $(
    ".institution-document .description.feed-content, .description.feed-content, .page__content",
  );
  const text = blocks
    .toArray()
    .map((node) => plain($(node).text()))
    .filter(Boolean);
  const body = [...new Set(text)].join("\n").slice(0, 12000);
  const title = plain($("h1").first().text());
  if (body.length < 450 || !title)
    throw new Error("La fuente oficial tiene poco texto verificable.");
  return { url, title, body };
}

const calendar = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
export async function readNews(candidate) {
  const $ = await loadOfficial(candidate.url);
  const dates = $(".institution-document__header p")
    .toArray()
    .map((node) =>
      normalize($(node).text()).match(/\b(\d{1,2}) de ([a-z]+) de (20\d{2})\b/),
    );
  const match = dates.find(Boolean);
  const month = match ? calendar.indexOf(match[2]) + 1 : 0;
  const sourceDate = month
    ? `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`
    : "";
  if (!sourceDate || (candidate.date && sourceDate !== candidate.date)) {
    throw new Error("No se pudo confirmar la fecha con el comunicado.");
  }
  const body = plain($(".description.feed-content").first().text()).slice(
    0,
    12000,
  );
  const title = plain($("h1").first().text());
  const agency = officialAgencies[candidate.agencyId];
  const image = $('meta[property="og:image"]').attr("content") ?? "";
  if (!agency || !title || body.length < 550)
    throw new Error("Nota oficial insuficiente.");
  return {
    url: candidate.url,
    title,
    body,
    date: sourceDate,
    agency,
    image: image.startsWith("https://cdn.www.gob.pe/") ? image : "",
  };
}

function relevance(title) {
  const t = normalize(title);
  return (
    (/\b(cts|gratificaciones?|aguinaldos?|utilidades|fonavi|subsidios?|bonos?|fise|bonogas|fose|bonificacion|indemnizacion)\b/.test(
      t,
    ) ||
      /\b(pago|cobro|abono|cronograma|devolucion|beneficio)\b.*\b(pension\w*|aport\w*|asegurad\w*|familias|beneficiari\w*)\b/.test(
        t,
      ) ||
      (/\bbecas?\b/.test(t) &&
        /\b(convocatoria|inscri\w*|postul\w*|ganador\w*|resultado\w*|preseleccion\w*|plazo|vacantes)\b/.test(t))) &&
    !/\b(www|sorteo|estafa|estafas|bonos? soberanos?)\b/.test(t)
  );
}

const topicTokens = (title) =>
  new Set(
    normalize(title)
      .match(/[a-z]{4,}/g)
      ?.filter(
        (word) =>
          ![
            "ministerio",
            "peruanos",
            "sobre",
            "para",
            "estos",
            "estas",
            "gobierno",
            "nacional",
            "region",
          ].includes(word),
      ) ?? [],
  );
function sharedTopicWords(a, b) {
  let overlap = 0;
  for (const word of a) if (b.has(word)) overlap++;
  return overlap;
}

export function nearDuplicate(first, second) {
  if (normalize(first) === normalize(second)) return true;
  const a = topicTokens(first);
  const b = topicTokens(second);
  const overlap = sharedTopicWords(a, b);
  return overlap >= 6 && overlap / (a.size + b.size - overlap) >= 0.72;
}

function backgroundNotes(article, candidates) {
  const topic = topicTokens(article.title);
  return candidates
    .filter((candidate) => candidate.agencyId === article.agencyId &&
      candidate.date < article.date &&
      Date.parse(article.date) - Date.parse(candidate.date) <= 30 * 86400000)
    .map((candidate) => ({
      candidate,
      overlap: sharedTopicWords(topic, topicTokens(candidate.title)),
    }))
    .filter(({ overlap }) => overlap >= 3)
    .sort((first, second) => second.overlap - first.overlap)
    .slice(0, 2)
    .map(({ candidate }) => candidate);
}

async function apifyDiscover(since) {
  const token = process.env.APIFY_TOKEN;
  if (!token) return [];
  const headers = {
    Authorization: "Bearer " + token,
    "Content-Type": "application/json",
  };
  const request = (path, options = {}) =>
    fetch("https://api.apify.com/v2/" + path, {
      ...options,
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(35000),
    });
  const response = await request(
    "actors/apify~web-search/runs?waitForFinish=20&timeout=30&maxTotalChargeUsd=0.05",
    {
      method: "POST",
      body: JSON.stringify({
        query:
          "site:gob.pe/institucion (bono OR subsidio) (convocatoria OR pago) after:" +
          since,
        countryCode: "PE",
        languageCode: "es",
        provider: "google",
        resolveRedirectUrls: false,
      }),
    },
  );
  if (!response.ok) throw new Error(`Apify HTTP ${response.status}.`);
  let { data: run } = await response.json();
  if (["READY", "RUNNING"].includes(run.status)) {
    const check = await request(
      `actor-runs/${encodeURIComponent(run.id)}?waitForFinish=15`,
    );
    if (!check.ok) throw new Error(`Apify HTTP ${check.status}.`);
    ({ data: run } = await check.json());
  }
  if (run.status !== "SUCCEEDED")
    throw new Error(`Apify terminó en ${run.status}.`);
  const dataset = await request(
    `datasets/${encodeURIComponent(run.defaultDatasetId)}/items?clean=true&limit=1`,
  );
  if (!dataset.ok) throw new Error(`Dataset de Apify HTTP ${dataset.status}.`);
  const [first] = await dataset.json();
  const links = (first?.results ?? []).slice(0, 8);
  const results = await Promise.allSettled(
    links.map(async ({ url, title }) => {
      let ref = newsReference(url);
      if (!ref && typeof url === "string") {
        const redirect = new URL(url);
        if (
          !["https://www.google.com", "https://www.google.com.pe"].includes(
            redirect.origin,
          ) ||
          !["/url", "/goto"].includes(redirect.pathname)
        )
          return null;
        const page = await fetch(redirect, {
          redirect: "manual",
          signal: AbortSignal.timeout(5000),
        });
        ref = newsReference(page.headers.get("location"));
      }
      return ref &&
        Object.hasOwn(officialAgencies, ref.agencyId) &&
        relevance(title ?? "")
        ? { ...ref, title, discovery: "apify", date: "" }
        : null;
    }),
  );
  return results.flatMap((r) =>
    r.status === "fulfilled" && r.value ? [r.value] : [],
  );
}

export async function discoverNews(today, seenIds = new Set()) {
  const since = firstNewsDay(today);
  const external = apifyDiscover(since).catch((error) => {
    console.warn("Apify sin resultados utilizables:", error.message);
    return [];
  });
  const press = discoverPress(today, relevance, seenIds);
  const entries = Object.entries(officialAgencies);
  let official = [];
  let successful = 0;
  for (let index = 0; index < entries.length; index += 5) {
    const results = await Promise.allSettled(
      entries
        .slice(index, index + 5)
        .map(([slug, agency]) => readAgency(slug, agency)),
    );
    for (const result of results) {
      if (result.status === "fulfilled") {
        successful++;
        official.push(...result.value);
      }
    }
  }
  console.log(`Listados oficiales leídos: ${successful}/${entries.length}.`);
  const deeper = ["midis", "onp", "vivienda", "pronabec", "sunafil", "mef", "bn", "produce"];
  const extraPages = await Promise.allSettled(deeper.map((slug) => readAgency(slug, officialAgencies[slug], 2)));
  for (const result of extraPages) if (result.status === "fulfilled") official.push(...result.value);
  const relevant = [...new Map(official.map((story) => [story.url, story])).values()].flatMap((story) => {
    const ref = newsReference(story.url);
    return ref &&
      story.date <= today &&
      relevance(story.title)
      ? [{ ...ref, date: story.date, title: story.title, discovery: "gob.pe" }]
      : [];
  });
  const candidates = relevant.filter(({ date }) => date >= since);
  candidates.sort((a, b) => b.date.localeCompare(a.date));
  const merged = new Map(
    [...(await external), ...candidates].map((item) => [item.id, item]),
  );
  const news = [...merged.values()].map((article) => ({
    ...article,
    background: article.date ? backgroundNotes(article, relevant) : [],
  }));
  const media = await press;
  if (successful === 0 && media.available === 0 && news.length === 0)
    throw new Error("Ninguna fuente de noticias respondió.");
  return [...news, ...media.articles];
}
