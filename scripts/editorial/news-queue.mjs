import { fenRelief, isFenReliefNotice } from "../../src/editorial/fen-relief.mjs";
import { newsWindowMs } from "../../src/editorial/news-window.mjs";
import { nearDuplicate, normalize } from "./sources.mjs";

function eventKey(article) {
  const title = normalize(article.title);
  if (isFenReliefNotice(article.id) || (
    article.date === fenRelief.date &&
    /\b500\b/.test(title) && /damnificad|pension 65/.test(title) &&
    /el nino|fen/.test(title) && !/arrendamiento|alquiler|huancavelica/.test(title)
  )) return "bono-fen-damnificados-2026-12-22";
  if (/\bmef\b/.test(title) && /habilit/.test(title) && /bono/.test(title) &&
      /\bfen\b|el nino/.test(title) && /preventivo|\b200\b/.test(title))
    return "mef-habilitacion-fen-" + article.date;
  if (/huancavelica|ascension/.test(title) && /bonos?/.test(title) &&
    /viviendas? temporales/.test(title)) return "apoyo-ascension-" + article.date;
  if (/cronograma/.test(title) && /pago/.test(title) && /pension/.test(title) &&
    /\b2027\b/.test(title)) {
    if (/\b(?:onp|19990)\b/.test(title) && !/reprogram|cambio|actualiz/.test(title))
      return "cronograma-onp-2027";
    return "cronograma-pensiones-2027-" + article.date;
  }
  return "";
}

export function sameNews(first, second) {
  if (first.id === second.id || (first.path && first.path === second.path)) return true;
  if (!first.date || !second.date || !first.title || !second.title ||
      Math.abs(Date.parse(first.date) - Date.parse(second.date)) > newsWindowMs) return false;
  const key = eventKey(first);
  return Boolean(key && key === eventKey(second)) || nearDuplicate(first.title, second.title);
}

export function groupNews(candidates) {
  const ordered = [...candidates].sort((a, b) =>
    Number(b.id === fenRelief.id) - Number(a.id === fenRelief.id) ||
    b.date.localeCompare(a.date) ||
    Number(a.discovery === "press") - Number(b.discovery === "press"),
  );
  const groups = [];
  for (const candidate of ordered) {
    const group = groups.find(([primary]) => sameNews(primary, candidate));
    if (group) group.push(candidate);
    else groups.push([candidate]);
  }
  return groups;
}
