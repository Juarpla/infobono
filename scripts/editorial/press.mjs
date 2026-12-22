import { load } from "cheerio";
import { limaDay } from "../../src/feed.ts";
import { pressReference, pressSources } from "../../src/editorial/press-sources.mjs";
import { isRecentNews } from "../../src/editorial/news-window.mjs";

const clean = (value) => value.replace(/\s+/gu, " ").trim();
const months = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });
const monthNames = Array.from({ length: 12 }, (_, month) =>
  months.format(new Date(Date.UTC(2020, month, 1))).toLowerCase(),
);
const browserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";

async function readPage(url) {
  let response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": browserAgent },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    throw new Error(error.cause?.code ?? error.cause?.message ?? error.message);
  }
  if (!response.ok) throw new Error("HTTP " + response.status);
  return load(await response.text());
}

async function readSource(source, url, parse) {
  try {
    return parse(await readPage(url));
  } catch (error) {
    if (!source.alternateOrigin) throw error;
    try {
      const alternate = new URL(new URL(url).pathname, source.alternateOrigin);
      return parse(await readPage(alternate));
    } catch (alternateError) {
      throw new Error(`${error.message}; dirección alternativa: ${alternateError.message}`);
    }
  }
}

function reference(value, base) {
  if (!value) return null;
  try {
    return pressReference(new URL(value, base));
  } catch {
    return null;
  }
}

function publishedDay($, agencyId) {
  const dates = [$('meta[property="article:published_time"]').attr("content")];
  $('script[type="application/ld+json"]').each((_, node) => {
    try {
      const data = JSON.parse($(node).text());
      for (const item of data?.["@graph"] ?? [data]) {
        if (item?.datePublished) dates.unshift(item.datePublished);
      }
    } catch {
      // Some articles also expose the date in their header.
    }
  });
  if (agencyId === "elperuano") dates.push($("#contenido time").attr("datetime"));
  for (const date of dates) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date)) continue;
    const time = new Date(date);
    if (!Number.isFinite(time.getTime())) continue;
    return /(?:Z|[+-]\d{2}:\d{2})$/i.test(date) ? limaDay(time) : date.slice(0, 10);
  }
  if (agencyId === "tvperu") {
    const text = clean($("main h3.lowercase").first().text()).toLowerCase();
    const match = text.match(/^(\d{1,2}) de ([a-z]+) del? (20\d{2})\b/);
    if (match) {
      const index = monthNames.indexOf(match[2]);
      if (index >= 0) return match[3] + "-" + String(index + 1).padStart(2, "0") + "-" + match[1].padStart(2, "0");
    }
  }
  return "";
}

export async function readPressArticle(candidate) {
  const source = pressSources[candidate.agencyId];
  return readSource(source, candidate.url, ($) => articleEvidence(candidate, source, $));
}

function articleEvidence(candidate, source, $) {
  const canonical = $('link[rel="canonical"]').attr("href");
  const article = canonical ? reference(canonical, candidate.url) : candidate;
  if (!article || article.id !== candidate.id) throw new Error("La nota tiene otra URL canónica.");
  const title = clean($(source.title).first().text());
  const date = publishedDay($, candidate.agencyId);
  const content = $(source.body).first();
  content.find("script, style, iframe, noscript, figure, .related, .social").remove();
  if (candidate.agencyId === "tvperu") {
    const related = content.children().filter((_, node) =>
      /^tambi[eé]n te puede interesar\b/i.test(clean($(node).text())),
    ).first();
    related.nextAll().remove();
    related.remove();
  }
  const body = clean(content.text()).slice(0, 12000);
  if (!title || !date || body.length < 550) throw new Error("Nota insuficiente.");
  return {
    ...article,
    title,
    date,
    evidence: { url: article.url, title, body, date, agency: source.agency, image: "" },
    discovery: "press",
    background: [],
  };
}

export async function discoverPress(today, isRelevant, seenIds) {
  const groups = await Promise.all(Object.entries(pressSources).map(async ([id, source]) => {
    const listings = await Promise.allSettled(source.listings.map((path) => {
      const url = source.origin + path;
      return readSource(source, url, ($) => {
        const candidates = [];
        let articleLinks = 0;
        $("a[href]").each((_, node) => {
          const anchor = $(node);
          const ref = reference(anchor.attr("href"), url);
          if (ref?.agencyId !== id) return;
          articleLinks++;
          const title = clean(anchor.attr("title") || anchor.text());
          if (!seenIds.has(ref.id) && !anchor.hasClass("bajada") && isRelevant(title)) candidates.push(ref);
        });
        if (!articleLinks) throw new Error("Sin enlaces a noticias.");
        return candidates;
      });
    }));
    const available = listings.filter(({ status }) => status === "fulfilled");
    if (!available.length) {
      const reasons = [...new Set(listings.map(({ reason }) => reason.message))];
      console.warn(`${source.agency}: listados inaccesibles (${reasons.join(", ")}).`);
      return { available: false, articles: [] };
    }
    const candidates = new Map();
    for (const { value } of available) for (const ref of value) candidates.set(ref.id, ref);
    const results = await Promise.allSettled([...candidates.values()].slice(0, 4).map((entry) =>
      readPressArticle(entry),
    ));
    const failed = results.filter(({ status }) => status === "rejected");
    if (failed.length) {
      const reasons = [...new Set(failed.map(({ reason }) => reason.message))];
      console.warn(`${source.agency}: ${failed.length} notas descartadas (${reasons.join(", ")}).`);
    }
    const articles = results.flatMap((result) => {
      if (result.status !== "fulfilled") return [];
      const { date, title } = result.value;
      return isRecentNews(date, today) && isRelevant(title) ? [result.value] : [];
    });
    console.log(`${source.agency}: ${available.length}/${source.listings.length} listados, ${articles.length} candidatas verificadas.`);
    return { available: true, articles };
  }));
  const offset = Math.floor(Date.parse(today) / 86400000) % groups.length;
  const rotated = [...groups.slice(offset), ...groups.slice(0, offset)];
  const articles = Array.from({ length: 4 }, (_, index) =>
    rotated.flatMap(({ articles }) => articles.slice(index, index + 1)),
  ).flat().sort((a, b) => b.date.localeCompare(a.date));
  return {
    available: groups.filter((group) => group.available).length,
    articles,
  };
}
