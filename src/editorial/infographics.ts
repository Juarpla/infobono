export type Icon = "news" | "calendar" | "check" | "id" | "bank" | "info";
type Fact = { label: string; text: string; icon: Icon };
type Standard = {
  label: string;
  title: string;
  kind: "cover" | "context" | "steps" | "details";
  facts: Fact[];
};
type Schedule = {
  label: string;
  title: string;
  kind: "schedule";
  payments: { label: string; amount: string; date: string }[];
  deadline: string;
};
type Results = {
  label: string;
  title: string;
  kind: "results";
  total: number;
  daily: number[];
  regions: { name: string; value: number }[];
};
export type NewsSlide = Standard | Schedule | Results;

const sentences = new Intl.Segmenter("es", { granularity: "sentence" });

export function excerpts(text: string) {
  return Array.from(sentences.segment(text.replace(/\s+/g, " ").trim()), ({ segment }) => segment.trim())
    .filter((sentence) => sentence.length >= 30);
}

function compact(text: string, limit = 140) {
  return text.length <= limit
    ? text
    : text.slice(0, limit).replace(/\s+\S*$/, "").replace(/[,;:]$/, "") + "…";
}

const fishermen: NewsSlide[] = [
  {
    kind: "cover",
    label: "Resumen",
    title: "Bono para pescadores artesanales",
    facts: [
      { label: "S/ 1 500", text: "Por beneficiario. Dos pagos de 750 soles.", icon: "bank" },
      { label: "A quién va dirigido", text: "Pescadores artesanales que figuran en el padrón de Produce.", icon: "check" },
    ],
  },
  {
    kind: "schedule",
    label: "Pagos y fechas",
    title: "Cuándo cobrar el bono",
    payments: [
      { label: "Primer pago", amount: "S/ 750", date: "Desde el 15 dic. 2026" },
      { label: "Segundo pago", amount: "S/ 750", date: "Desde el 15 feb. 2027" },
    ],
    deadline: "Hasta el 31 mar. 2027",
  },
  {
    kind: "steps",
    label: "Cómo cobrar",
    title: "Del padrón a la agencia",
    facts: [
      { label: "Revisa el padrón", text: "Confirma que figuras en la consulta oficial de Produce.", icon: "check" },
      { label: "Lleva tu DNI", text: "Presenta tu documento vigente al momento de cobrar.", icon: "id" },
      { label: "Acude al banco", text: "Cobra en una agencia del Banco de la Nación dentro del plazo.", icon: "bank" },
    ],
  },
  {
    kind: "results",
    label: "Avance y regiones",
    title: "Así avanzaron los cobros",
    total: 55860,
    daily: [18406, 9216, 5083],
    regions: [
      { name: "Piura", value: 7149 },
      { name: "Lima", value: 5721 },
      { name: "Ica", value: 3699 },
      { name: "Callao", value: 3230 },
      { name: "Arequipa", value: 2939 },
    ],
  },
];

type Article = {
  id: string;
  headline: string;
  intro: string;
  details: string;
  sections: { heading: string; paragraphs: string[] }[];
};

export function newsSlides(article: Article): NewsSlide[] {
  // The amounts, dates and series come from this specific December report.
  if (article.id === "1489994") return fishermen;

  const take = (text: string) => compact(excerpts(text)[0] ?? text);
  const context: Fact = { label: "Qué debes saber", text: take(article.details), icon: "info" };
  const actions = excerpts([article.details, ...article.sections.flatMap(({ paragraphs }) => paragraphs)].join(" "))
    .filter((line) => /^(?:si\b.{0,100},\s*)?(?:consulta|revisa|verifica|confirma|acude|comprueba|registra|presenta|conserva|solicita|guarda|ingresa|contacta)\b/i.test(line))
    .filter((line) => line.length <= 156);
  const actionFacts = [...new Set(actions)].slice(0, 2).map((text, index): Fact => ({
    label: index === 0 ? "Recomendación" : "Ten en cuenta",
    text,
    icon: "check",
  }));
  const used = new Set([take(article.intro), take(article.details), ...actionFacts.map(({ text }) => compact(text))]);
  const sectionFacts = article.sections.flatMap(({ heading, paragraphs }) => {
    const sentence = excerpts(paragraphs[0] ?? "").find((line) => !used.has(compact(line)));
    if (!sentence) return [];
    const text = compact(sentence);
    used.add(text);
    return [{ label: compact(heading, 65), text, icon: "info" as const }];
  });
  const considerations = sectionFacts.slice(1, 3);
  const additional = sectionFacts.slice(3, 5);

  return [
    {
      kind: "cover",
      label: "Resumen",
      title: article.headline,
      facts: [{ label: "Qué pasó", text: take(article.intro), icon: "news" }],
    },
    {
      kind: "context",
      label: "Lo esencial",
      title: "Lo esencial de la noticia",
      facts: [context, ...sectionFacts.slice(0, 1)],
    },
    {
      kind: "steps",
      label: actionFacts.length ? "Qué hacer" : "Qué tener en cuenta",
      title: actionFacts.length ? "Qué puedes hacer" : "Qué tener en cuenta",
      facts: actionFacts.length ? actionFacts : considerations.length ? considerations : [context],
    },
    {
      kind: "details",
      label: "Más detalles",
      title: "Más detalles de la noticia",
      facts: additional.length ? additional : [context],
    },
  ];
}
