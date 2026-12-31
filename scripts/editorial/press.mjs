import { photoCandidates, firstAvailablePhoto } from "./source-photo.mjs";
import { load } from "cheerio";
import { limaDay } from "../../src/feed.ts";
import { pressReference, pressSources } from "../../src/editorial/press-sources.mjs";
import { firstNewsDay, isRecentNews } from "../../src/editorial/news-window.mjs";

const clean = (value) => value.replace(/\s+/gu, " ").trim();
const months = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });
const monthNames = Array.from({ length: 12 }, (_, month) =>
  months.format(new Date(Date.UTC(2020, month, 1))).toLowerCase(),
);
const browserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";

async function request(url, options) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { "User-Agent": browserAgent, ...options?.headers },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    throw new Error(error.cause?.code ?? error.cause?.message ?? error.message);
  }
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response;
}

async function readPage(url, options) {
  return load(await (await request(url, options)).text());
}

async function readSource(source, url, parse) {
  try {
    return parse(await readPage(url));
  } catch (error) {
    if (!source.alternateOrigin) throw error;
    try {
      const original = new URL(url);
      const alternate = new URL(original.pathname + original.search, source.alternateOrigin);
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

async function articleEvidence(candidate, source, $) {
  const canonical = $('link[rel="canonical"]').attr("href");
  const article = canonical ? reference(canonical, candidate.url) : candidate;
  if (!article || article.id !== candidate.id) throw new Error("La nota tiene otra URL canónica.");
  const title = clean($(source.title).first().text());
  const date = publishedDay($, candidate.agencyId);
  const photos = photoCandidates($, article.url, article.agencyId);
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
    evidence: { url: article.url, title, body, date, agency: source.agency, image: await firstAvailablePhoto(photos) },
    discovery: "press",
    background: [],
  };
}

function listingEntries($, url, id, selector) {
  const articles = new Map();
  $(selector).each((_, node) => {
    const anchor = $(node);
    const ref = reference(anchor.attr("href"), url);
    const title = clean(anchor.text() || anchor.attr("title") || "");
    if (!title || ref?.agencyId !== id) return;
    if (id === "tvperu" && !new URL(ref.url).pathname.startsWith("/noticias/economia/")) return;
    articles.set(ref.id, { ...ref, title });
  });
  if (!articles.size) throw new Error("Sin titulares reconocibles en el listado.");
  return [...articles.values()];
}

async function* andinaPages(source, url) {
  let $ = await readPage(url);
  for (let number = 1; number <= source.pages; number++) {
    if ($(".pagination .active").first().text().trim() !== String(number))
      throw new Error(`Andina no devolvió la página ${number}.`);
    yield { number, entries: listingEntries($, url, "andina", "main #carousel1 h1 a[href], main .card-panel h3 a[href]") };
    if (number === source.pages) return;
    const next = $(".pagination").first().find("a").filter((_, node) =>
      $(node).text().trim() === String(number + 1),
    ).first();
    if (!next.length) return;
    const action = next.attr("href")?.match(/^javascript:WebForm_DoPostBackWithOptions\(new WebForm_PostBackOptions\("([^"]+)", "", false, "", "([^"]+)"/);
    if (!action || action[2] !== source.listing ||
      !/^ctl00\$ContentPlaceHolder1\$rptPaginacion[12]\$ctl\d+\$lnkbtnPaging$/.test(action[1]))
      throw new Error("Andina cambió el control de paginación.");
    const form = new URLSearchParams();
    $("#form1 input[type=hidden][name]").each((_, node) => {
      form.set($(node).attr("name"), $(node).attr("value") ?? "");
    });
    if (!form.has("__VIEWSTATE")) throw new Error("Falta el estado del paginador de Andina.");
    form.set("__EVENTTARGET", action[1]);
    form.set("__EVENTARGUMENT", "");
    $ = await readPage(url, { method: "POST", body: form, headers: { Origin: source.origin, Referer: url } });
  }
}

function elPeruanoEntries(rows, url, section) {
  return rows.flatMap((row) => {
    const ref = reference(row?.URLFriendLy, url);
    const stamp = typeof row?.dtmFecha === "string" && row.dtmFecha.match(/^\/Date\((\d+)\)\/$/);
    const date = stamp && new Date(Number(stamp[1]));
    const title = typeof row?.vchTitulo === "string" ? clean(load(row.vchTitulo, {}, false).text()) : "";
    return ref?.agencyId === "elperuano" && String(row.intSeccionId) === section &&
      title && date && Number.isFinite(date.getTime()) ? [{ ...ref, title, date: limaDay(date) }] : [];
  });
}

async function* elPeruanoPages(url, since) {
  const $ = await readPage(url);
  const section = $("#se").attr("value");
  if (!section || !/^\d+$/.test(section)) throw new Error("El Peruano no identificó su sección Economía.");
  const endpoint = new URL("/portal/_GetNoticiasSeccionPagingWorker", url);
  const frontPage = new URL("/portal/_GetPortadaSeccion", url);
  frontPage.searchParams.set("id", section);
  const options = { headers: { Referer: url, "X-Requested-With": "XMLHttpRequest", Accept: "application/json" } };
  const lead = request(frontPage, options).then((response) => response.json())
    .then((row) => elPeruanoEntries([row], url, section)).catch(() => []);
  const pageSize = 10;
  const visited = new Set();
  for (let number = 1; ; number++) {
    endpoint.search = new URLSearchParams({ idsec: section, pageIndex: number, pageSize }).toString();
    const response = await request(endpoint, options);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("El Peruano cambió el formato de su listado.");
    if (!rows.length) {
      if (number === 1 && (await lead).length) yield { number, entries: await lead };
      return;
    }
    const entries = elPeruanoEntries(rows, url, section);
    if (!entries.length || entries.every(({ id }) => visited.has(id)))
      throw new Error(`El Peruano devolvió datos repetidos o irreconocibles en la página ${number}.`);
    entries.forEach(({ id }) => visited.add(id));
    yield { number, entries: number === 1 ? [...entries, ...await lead] : entries };
    // The section is ordered newest first. Historical pages cannot feed the current edition.
    if (rows.length < pageSize || (rows.length === entries.length && entries.every(({ date }) => date < since))) return;
  }
}

async function* newsSectionPages(id, source, url) {
  const selector = id === "tvperu" ? "main .views-row h2 a[href]" : ".item-noticia .titulo-20 a[href]";
  let next = url;
  for (let number = 1; number <= (source.pages ?? 1) && next; number++) {
    const page = await readSource(source, next, ($) => {
      const current = $(".pager [aria-current=page]").text().trim();
      if (id === "tvperu" && (number > 1 || current) && !current.endsWith(String(number)))
        throw new Error(`TVPerú no devolvió la página ${number}.`);
      return {
        entries: listingEntries($, url, id, selector),
        next: $(".pager a[rel=next]").attr("href"),
      };
    });
    yield { number, entries: page.entries };
    const candidate = page.next && new URL(page.next, next);
    next = candidate && candidate.origin === source.origin && candidate.pathname === source.listing &&
      candidate.search === "?page=" + number ? candidate.href : null;
  }
}

export async function readPressListings(id, today) {
  const source = pressSources[id];
  const url = source.origin + source.listing;
  const iterator = id === "andina" ? andinaPages(source, url)
    : id === "elperuano" ? elPeruanoPages(url, firstNewsDay(today)) : newsSectionPages(id, source, url);
  const pages = [];
  try {
    for await (const page of iterator) pages.push(page);
    return { pages };
  } catch (error) {
    return { pages, error: error.message };
  }
}

export async function discoverPress(today, isRelevant, seenIds) {
  const groups = await Promise.all(Object.entries(pressSources).map(async ([id, source]) => {
    const { pages, error } = await readPressListings(id, today);
    if (error) console.warn(`${source.agency}: ${error}`);
    const entries = [...new Map(pages.flatMap((page) => page.entries).map((ref) => [ref.id, ref])).values()];
    const candidates = entries.filter((ref) =>
      !seenIds.has(ref.id) && isRelevant(ref.title) && (!ref.date || isRecentNews(ref.date, today)),
    );
    const articles = [];
    const rejected = new Set();
    for (let index = 0; index < candidates.length && articles.length < 4; index += 4) {
      const results = await Promise.allSettled(candidates.slice(index, index + 4).map(readPressArticle));
      for (const result of results) {
        if (result.status === "rejected") rejected.add(result.reason.message);
        else if (isRecentNews(result.value.date, today) && isRelevant(result.value.title)) articles.push(result.value);
      }
    }
    if (rejected.size) console.warn(`${source.agency}: notas descartadas (${[...rejected].join(", ")}).`);
    console.log(`${source.agency}: ${pages.length} páginas, ${entries.length} titulares únicos y ${Math.min(4, articles.length)} candidatas verificadas.`);
    return { available: pages.length > 0, articles: articles.slice(0, 4) };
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
