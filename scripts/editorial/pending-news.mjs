import { newsReference } from "../../src/editorial/publication.mjs";
import { isRecentNews } from "../../src/editorial/news-window.mjs";
import { editorialRequest } from "./editorial-api.mjs";
import { retryTransient } from "./retry.mjs";
import { readAgency } from "../../src/feed.ts";
import { apifySearch, readNews, officialAgencies } from "./sources.mjs";
import { contextPlan } from "./news-context.mjs";

const run = [process.env.GITHUB_RUN_ID, process.env.GITHUB_RUN_ATTEMPT].join("-");
const request = body => retryTransient(() => editorialRequest("pendientes", { body }));

export async function loadPending(publish) {
  if (publish) await request({ action: "sync" });
  const rows = await retryTransient(() => editorialRequest("pendientes", { params: { history: "true" } }));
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

// Share searches across related cases and respect the USD 0.05 budget per run.
export function supplementalSearch(today, queue) {
  // Reserve the five searches for distinct subjects, prioritising missing context.
  const priority = entry => ({ format: 0, length: 0, skip: 1, audit: 2, numbers: 2 }[entry.pending?.status] ?? 3);
  const reserved = new Set([...queue].sort((a, b) => priority(a) - priority(b))
    .map(entry => contextPlan(entry).query).filter(Boolean));
  const selected = new Set([...reserved].slice(0, 5));
  const searches = new Map();
  const listings = new Map();
  async function search(query, notes, entry) {
    if (!process.env.APIFY_TOKEN) {
      notes.push("Apify sin configurar. Se revisaron las fuentes disponibles.");
      return [];
    }
    if (!searches.has(query)) {
      if (searches.size >= 5 || !selected.has(contextPlan(entry).query)) {
        notes.push(`Apify · Sin cupo para «${query}». Se consultan fuentes directas.`);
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

  return async (entry, primary, known, notes) => {
    const { query, agency, score } = contextPlan({ ...primary, agencyId: newsReference(primary.url)?.agencyId });
    if (!query) return [];
    if (Object.hasOwn(officialAgencies, agency) && !listings.has(agency))
      listings.set(agency, readAgency(agency, officialAgencies[agency]).catch(() => []));
    const [links, direct] = await Promise.all([search(query, notes, entry), listings.get(agency) ?? []]);
    const refs = new Map();
    for (const link of [...links, ...direct, ...(entry.background ?? [])]) {
      const ref = newsReference(link.url);
      if (!ref || !Object.hasOwn(officialAgencies, ref.agencyId) || known.has(ref.url)) continue;
      const rank = link.title ? score({ ...ref, title: link.title }) : 1;
      if (rank && !refs.has(ref.id)) refs.set(ref.id, { ref, rank });
    }
    const candidates = [...refs.values()].sort((a, b) => b.rank - a.rank).slice(0, 8);
    const results = await Promise.allSettled(candidates.map(({ ref }) => readNews(ref)));
    return results.flatMap((result, index) => {
      if (result.status !== "fulfilled") return [];
      const article = result.value;
      const age = Date.parse(today) - Date.parse(article.date);
      if (!Number.isFinite(age) || age < 0 || age > 365 * 86400000) return [];
      const rank = score({ ...article, agencyId: candidates[index].ref.agencyId });
      return rank ? [{ article, rank }] : [];
    }).sort((a, b) => b.rank - a.rank || b.article.date.localeCompare(a.article.date))
      .slice(0, 2).map(({ article }) => article);
  };
}
