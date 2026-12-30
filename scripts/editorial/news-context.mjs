import { normalize, officialAgencies } from "./sources.mjs";

const region = /\b(?:madre de dios|la libertad|san martin|amazonas|ancash|apurimac|arequipa|ayacucho|cajamarca|callao|cusco|huancavelica|huanuco|ica|junin|lambayeque|lima|loreto|moquegua|pasco|piura|puno|tacna|tumbes|ucayali)\b/;
const farming = /\b(?:agricult\w*|agricol\w*|agrari\w*|agropecuari\w*|cultivos?|productores del campo)\b/;
const fishing = /\b(?:pescador\w*|pesca artesanal|pesquer\w*)\b/;
const rent = /\b(?:arrendamiento|bonos? de alquiler|bae)\b/;
const storm = /\b(?:fen|el nino)\b/;
const relief = /\b(?:bonos?|subsidios?|credito\w*|ayudas?|apoyo\w*|maquinaria|combustible|financiamiento|seguro\w*|pagos?|abonos?)\b/;
const programs = [
  [/\bbeca\s*18\b/, "pronabec", "Beca 18"],
  [rent, "vivienda", "bono arrendamiento"],
  [/\btecho propio\b/, "vivienda", "Techo Propio"],
  [/\bpension 65\b/, "pension65", "Pensión 65"],
  [/\bfonavi\b/, "mef", "Fonavi"],
  [/\b(?:gratificaciones?|cts|utilidades)\b/, "sunafil"],
  [/\b(?:onp|pensiones|pensionistas)\b/, "onp", "pensiones"],
];
const stop = new Set(("entre sobre para desde como estas hasta indica informa millones publica lanza " +
  "beneficio gobierno nuevo nueva nuevos nuevas peru peruanos peruano nacional ministerio anuncia " +
  "presenta mediante seran otros tiene estan durante nivel estado").split(" "));

function keywords(text) {
  return [...new Set((text.match(/[a-z]{5,}/g) ?? []).filter(w => !stop.has(w)))];
}

// Search uses only words from the story or a controlled sector/program vocabulary.
// In particular, El Niño is a cause shared by many unrelated benefits.
export function contextPlan({ title, body = "", agencyId }) {
  const headline = normalize(title);
  const lead = normalize(body.slice(0, 650));
  const place = headline.match(region)?.[0];
  const agency = Object.hasOwn(officialAgencies, agencyId) ? agencyId : "";
  const plan = (org, query, accepts) => ({
    agency: org, query: [org, query, place].filter(Boolean).join(" "),
    score(article) {
      const title = normalize(article.title);
      const lead = normalize((article.body ?? "").slice(0, 850));
      if (!accepts(title, lead)) return 0;
      const local = place && (title.includes(place) || lead.includes(place));
      return 1 + Number(org === article.agencyId) + (local ? 3 : 0);
    },
  });

  const sector = (pattern, org, query) => plan(org, query, (t, b) =>
    pattern.test(t) && (relief.test(t) || relief.test(b)));
  if (farming.test(headline) || /\bmidagri\b/.test(headline) ||
    (agency === "midagri" && farming.test(lead)))
    return sector(farming, "midagri", "agricultores " + (/credito/.test(headline) ? "créditos" : "apoyo agrícola"));
  if (fishing.test(headline)) return sector(fishing, "produce", /bono/.test(headline) ? "bono pescadores" : "pesca artesanal");

  if (/\b(?:mtpe|ministerio de trabajo)\b/.test(headline) && /resultados.*gestion/.test(headline))
    return plan("mtpe", "resultados gestión trabajadores", t =>
      /trabajadores|laborales/.test(t) && /gestion|resultados|acuerdos|dialogo/.test(t));
  for (const [pattern, org, name] of programs) {
    const match = headline.match(pattern);
    if (match) {
      const label = name ?? match[0];
      return plan(org, label, t => name ? pattern.test(t) : t.split(/\W+/).includes(label));
    }
  }
  if (storm.test(headline) && /\bbono\b/.test(headline)) {
    const amount = headline.match(/\bs\s*\/\.?\s*(\d+)\b(?![.,]\d|\s+\d{3}\b)/)?.[1];
    const label = headline.match(/\b(preventivo|damnificados|extraordinario)\b/)?.[0];
    return plan(agency, ["bono FEN", label, amount].filter(Boolean).join(" "), t => {
      if (!storm.test(t) || !/\bbono\b/.test(t) || farming.test(t) || fishing.test(t) || rent.test(t)) return false;
      const other = t.match(/\bs\s*\/\.?\s*(\d+)/)?.[1];
      if (other && amount) return amount === other;
      return Boolean(label && t.includes(label));
    });
  }

  const terms = keywords(headline).filter(w => w !== place && w !== agency);
  if (terms.length < 3) terms.push(...keywords(lead).filter(w => !terms.includes(w)).slice(0, 3));
  const anchors = terms.slice(0, 6);
  return plan(agency, anchors.join(" "), t => anchors.filter(w => t.split(/\W+/).includes(w)).length >= 2);
}
