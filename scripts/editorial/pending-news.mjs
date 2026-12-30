import { newsReference } from "../../src/editorial/publication.mjs";
import { isRecentNews } from "../../src/editorial/news-window.mjs";
import { editorialRequest } from "./editorial-api.mjs";
import { retryTransient } from "./retry.mjs";
import { readAgency } from "../../src/feed.ts";
import { apifySearch, normalize, readNews, officialAgencies } from "./sources.mjs";

const run = [process.env.GITHUB_RUN_ID, process.env.GITHUB_RUN_ATTEMPT].join("-");
const request = body => retryTransient(() => editorialRequest("pendientes", { body }));

export async function loadPending(publish) {
  if (publish) await request({ action: "sync" });
  const rows = await request();
  if (!Array.isArray(rows)) throw new Error("D1 no devolvió la cola de pendientes.");
  return rows.map(row => ({
    ...newsReference(row.source), date: row.date, title: row.title, pending: row,
    background: row.background.map(newsReference).filter(Boolean),
  }));
}

export function pendingGroup(entry) {
  return [entry, ...entry.pending.related.map(newsReference).filter(Boolean)];
}

export function closePending(entry, reason) {
  return request({ action: "close", source: entry.url, reason });
}

export async function savePending(entry, row, today) {
  const { primary, status, related, decision } = row;
  const date = primary.date || entry.date || today;
  if (!isRecentNews(date, today)) return closePending(entry, "expired");
  const previous = entry.pending;
  const draft = row.savedDraft ?? row.draft ?? previous?.draft ?? null;
  const item = {
    source: entry.url, date, title: (primary.title || entry.title || "").slice(0, 600), status,
    related: related.map(item => item.url).filter(url => url !== entry.url).slice(0, 8),
    background: [...new Set([...(row.supplements ?? []).map(item => item.url),
      ...(entry.background ?? []).map(item => item.url)])].slice(0, 6),
    findings: [decision, ...(row.findings ?? [])].filter(Boolean).slice(0, 8).map(text => text.slice(0, 600)),
    draft: JSON.stringify(draft).length <= 40000 ? draft : null,
  };
  await request({ action: "save", item, run });
}

function topic(title) {
  const text = normalize(title);
  if (/\bbeca 18\b/.test(text)) return "Beca 18";
  if (/pescador/.test(text) && /bono|fen/.test(text)) return "bono pescador";
  if (/arrendamiento|bono de alquiler/.test(text)) return "bono arrendamiento vivienda";
  if (/bono/.test(text) && /\bfen\b|el nino/.test(text))
    return /\b500\b/.test(text) ? "bono damnificados 500" : "bono preventivo 200";
  if (/agricultura|agricultores/.test(text) && /piura/.test(text)) return "agricultura Piura";
  return (text.match(/[a-z]{5,}/g) ?? []).slice(0, 6).join(" ");
}

// Share searches across related cases and respect the USD 0.05 budget per run.
export function supplementalSearch(today) {
  const searches = new Map();
  const listings = new Map();
  async function search(query, notes) {
    if (!process.env.APIFY_TOKEN) {
      notes.push("Apify sin configurar. Se revisaron las fuentes disponibles.");
      return [];
    }
    if (!searches.has(query)) {
      if (searches.size >= 5) {
        notes.push("Apify alcanzó el presupuesto de búsquedas de esta ejecución.");
        return [];
      }
      searches.set(query, apifySearch("site:gob.pe/institucion " + query, true));
    }
    try {
      const links = await searches.get(query);
      notes.push(`Apify · ${links.length} enlaces de entidades admitidas para «${query}».`);
      return links;
    } catch (error) {
      notes.push("Apify · " + error.message);
      return [];
    }
  }

  return async (entry, known, notes) => {
    const query = topic(entry.title);
    if (!query) return [];
    const words = normalize(query).split(" ");
    const matches = title => {
      const value = normalize(title);
      return words.filter(word => value.includes(word)).length >= Math.min(words.length, Math.max(2, Math.ceil(words.length / 2)));
    };
    const agency = /vivienda|arrendamiento/.test(query) ? "vivienda" :
      /pescador/.test(query) ? "produce" : entry.agencyId;
    if (Object.hasOwn(officialAgencies, agency) && !listings.has(agency))
      listings.set(agency, readAgency(agency, officialAgencies[agency]).catch(() => []));
    const [links, direct] = await Promise.all([search(query, notes), listings.get(agency) ?? []]);
    const refs = new Map();
    for (const link of [...links, ...direct]) {
      const ref = newsReference(link.url);
      if (ref && !known.has(ref.url) && matches(link.title || "")) refs.set(ref.id, ref);
    }
    const results = await Promise.allSettled([...refs.values()].slice(0, 6).map(readNews));
    return results.flatMap(result => {
      if (result.status !== "fulfilled") return [];
      const article = result.value;
      if (article.date > today || Date.parse(today) - Date.parse(article.date) > 60 * 86400000) return [];
      return matches(article.title) ? [article] : [];
    }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
  };
}
