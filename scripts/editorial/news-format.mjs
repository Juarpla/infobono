// Repair structure only. Keep every claim for the numeric checks and the independent audit.
const clean = value => typeof value === "string"
  ? value.replace(/\*\*([^*\n]+)\*\*/g, "$1").replace(/\s+/gu, " ").trim()
  : value;
const isRecord = value => value && typeof value === "object" && !Array.isArray(value);
const segmenter = new Intl.Segmenter("es", { granularity: "sentence" });

function splitAtSentence(text, max) {
  if (typeof text !== "string" || text.length <= max) return [text];
  const cuts = [...segmenter.segment(text)].map(part => part.index)
    .filter(i => i >= 12 && i <= max && text.length - i >= 12);
  if (!cuts.length) return [text];
  const cut = cuts.at(-1);
  return [text.slice(0, cut).trim(), text.slice(cut).trim()];
}

export function normalizeDraft(input) {
  if (!isRecord(input) || input.skip === true) return input;
  const draft = { ...input };
  for (const key of ["headline", "intro", "details"]) {
    if (typeof draft[key] === "string") draft[key] = clean(draft[key]);
  }
  let sections = input.sections;
  if (isRecord(sections) && Object.values(sections).every(v => Array.isArray(v) || typeof v === "string"))
    sections = Object.entries(sections).map(([heading, paragraphs]) => ({ heading, paragraphs }));
  if (!Array.isArray(sections)) return draft;
  draft.sections = sections.map(item => {
    if (!isRecord(item)) return item;
    const label = clean(item.heading ?? item.title);
    const heading = typeof label === "string" ? label.replace(/^#+\s+/, "") : label;
    let paragraphs = item.paragraphs ?? item.content;
    if (typeof paragraphs === "string") paragraphs = paragraphs.split(/\n+/);
    if (!Array.isArray(paragraphs) || !paragraphs.every(p => typeof p === "string")) return item;
    // Solo copias literales dentro de la misma sección. No fusionar cifras parecidas.
    const unique = new Set(paragraphs.map(clean).filter(Boolean));
    paragraphs = [...unique].flatMap(p => splitAtSentence(p, 1250));
    return { ...item, heading, paragraphs };
  });
  const [intro, extraIntro] = splitAtSentence(draft.intro, 700);
  if (extraIntro && typeof draft.details === "string") {
    draft.intro = intro;
    draft.details = extraIntro + " " + draft.details;
  }
  const [details, extraDetails] = splitAtSentence(draft.details, 1000);
  const first = draft.sections[0]?.paragraphs;
  if (extraDetails && Array.isArray(first) && first.every(p => typeof p === "string")) {
    draft.details = details;
    first.unshift(extraDetails);
  }
  for (const section of draft.sections) {
    const ps = section?.paragraphs;
    if (!Array.isArray(ps) || !ps.every(p => typeof p === "string")) continue;
    while (ps.length > 4) {
      const i = ps.findIndex((p, i) => i > 0 && p.length + ps[i - 1].length < 1250);
      if (i < 0) break;
      ps.splice(i - 1, 2, ps[i - 1] + " " + ps[i]);
    }
  }
  return draft;
}
