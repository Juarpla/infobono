import { fenPreventive, isFenReliefNotice } from "./fen-relief.mjs";

export type Icon = "news" | "calendar" | "check" | "id" | "bank" | "info" | "phone" | "web";
type Fact = { label: string; text: string; icon: Icon };
type Heading = { label: string; title: string };
type Standard = {
  kind: "cover" | "context" | "steps" | "eligibility" | "details";
  facts: Fact[];
  coverMode?: "title-first" | "image-first";
  keepFacts?: true;
} & Heading;
type Milestone = { label: string; value: string; text: string; icon?: Icon };
type Schedule = Heading & {
  kind: "schedule";
  caption: string;
  events: [Milestone, Milestone];
  deadline?: { label: string; value: string };
};
type Highlight = Heading & {
  kind: "highlight";
  value: string;
  context: string;
  icon: Icon;
};
type Comparison = Heading & {
  kind: "comparison";
  items: [Milestone, Milestone];
  sequence?: true;
  bars?: true;
};
type Results = Heading & {
  kind: "results";
  total: number;
  daily: number[];
  regions: { name: string; value: number }[];
};
type CalendarTable = Heading & {
  kind: "calendar-table";
  groups: string[];
  rows: { month: string; days: number[] }[];
};
type VisitWindows = Heading & {
  kind: "visit-windows";
  rows: { month: string; start: number; end: number }[];
};
export type NewsSlide = Standard | Schedule | Highlight | Comparison | Results | CalendarTable | VisitWindows;

// Anexo 03, R.V.M. 0012-2026-EF/11.01: https://busquedas.elperuano.pe/dispositivo/NL/2585714-1
const onp2027 = [
  { month: "Ene", days: [11, 12, 13, 14], start: 16, end: 25 },
  { month: "Feb", days: [5, 8, 9, 10], start: 11, end: 20 },
  { month: "Mar", days: [5, 8, 9, 10], start: 11, end: 20 },
  { month: "Abr", days: [7, 8, 9, 12], start: 13, end: 22 },
  { month: "May", days: [7, 10, 11, 12], start: 13, end: 22 },
  { month: "Jun", days: [8, 9, 10, 11], start: 14, end: 23 },
  { month: "Jul", days: [7, 8, 9, 12], start: 13, end: 24 },
  { month: "Ago", days: [9, 10, 11, 12], start: 14, end: 23 },
  { month: "Set", days: [7, 8, 9, 10], start: 13, end: 22 },
  { month: "Oct", days: [7, 11, 12, 13], start: 14, end: 23 },
  { month: "Nov", days: [8, 9, 10, 11], start: 13, end: 22 },
  { month: "Dic", days: [7, 10, 13, 14], start: 14, end: 24 },
];

const pensionCalendar: NewsSlide[] = [
  {
    kind: "cover", label: "Portada", title: "Pensiones ONP 2027",
    facts: [{ label: "Régimen", text: "Calendario del régimen 19990", icon: "calendar" }],
  },
  {
    kind: "calendar-table", label: "Abono en cuenta", title: "Abonos en cuenta 2027",
    groups: ["A–C", "D–L", "M–Q", "R–Z"], rows: onp2027,
  },
  {
    kind: "visit-windows", label: "Pago a domicilio", title: "A domicilio en 2027",
    rows: onp2027,
  },
  {
    kind: "steps", label: "Cómo leer las fechas", title: "Ubica tu fecha", keepFacts: true,
    facts: [
      { label: "En cuenta", text: "Cruza el mes con la inicial de tu apellido paterno.", icon: "bank" },
      { label: "A domicilio", text: "Si ya tienes el servicio, confirma tu visita con la ONP.", icon: "calendar" },
    ],
  },
];

export function slideText(slide: NewsSlide): string[] {
  const eventText = ({ label, value, text }: Milestone) => `${label}. ${value}. ${text}`;
  if (slide.kind === "schedule") return [
    slide.caption, ...slide.events.map(eventText),
    ...(slide.deadline ? [`${slide.deadline.label}. ${slide.deadline.value}.`] : []),
  ];
  if (slide.kind === "highlight") return [`${slide.value}. ${slide.context}`];
  if (slide.kind === "comparison") return slide.items.map(eventText);
  if (slide.kind === "calendar-table") return [
    "Abonos de 2027 por inicial del apellido paterno.",
    ...slide.rows.map(({ month, days }) => `${month}: ${days.map((day, index) => `${slide.groups[index]} día ${day}`).join(", ")}.`),
  ];
  if (slide.kind === "visit-windows") return [
    "Periodos de visitas de 2027.",
    ...slide.rows.map(({ month, start, end }) => `${month}: del ${start} al ${end}.`),
    "Consulta a la ONP para confirmar tu visita.",
  ];
  if (slide.kind === "results") return [
    `Beneficiarios registrados: ${slide.total}.`,
    ...slide.daily.map((value, index) => `Cobros del día ${index + 1}: ${value}.`),
    ...slide.regions.map(({ name, value }) => `Cobros en ${name} al tercer día: ${value}.`),
  ];
  return slide.facts.map(({ label, text }) => `${label}. ${text}`);
}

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

function firstFact(text: string, limit = 205) {
  const first = sentences.segment(text.replace(/\s+/g, " ").trim())[Symbol.iterator]().next().value?.segment.trim();
  return compact(first ?? "", limit);
}

function stepSummary(step: string) {
  const sentence = firstFact(step, Infinity);
  // Preserve the instruction when its examples or percentages cannot fit together.
  const instruction = sentence.split(/[:;]/, 1)[0];
  if (sentence.length > 155 && instruction.length >= 42 && instruction.length <= 154)
    return instruction + ".";
  return compact(sentence, 155);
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
    caption: "Bono para pescadores artesanales",
    events: [
      { label: "Primer pago", value: "S/ 750", text: "Desde el 15 dic. 2026" },
      { label: "Segundo pago", value: "S/ 750", text: "Desde el 15 feb. 2027" },
    ],
    deadline: { label: "Límite de ambos pagos", value: "Hasta el 31 mar. 2027" },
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

const housingInspections: NewsSlide[] = [
  {
    kind: "cover", label: "Qué pasó", title: "Revisaron viviendas en Piura y Tumbes",
    facts: [{ label: "Inspección", text: "Vivienda inspeccionó casas dañadas por las lluvias para identificar a las familias que necesitan alojamiento temporal.", icon: "news" }],
  },
  {
    kind: "comparison", label: "Viviendas revisadas", title: "Viviendas inhabitables revisadas", bars: true,
    items: [
      { label: "Piura", value: "63", text: "Distrito de Veintiséis de Octubre." },
      { label: "Tumbes", value: "76", text: "Distrito de Aguas Verdes." },
    ],
  },
  {
    kind: "steps", label: "Qué hacer", title: "Consulta por tu vivienda",
    facts: [
      { label: "Paso 1", text: "Pregunta a tu municipalidad si inspeccionaron tu vivienda.", icon: "check" },
      { label: "Paso 2", text: "Pide conocer el resultado de la evaluación.", icon: "check" },
    ],
  },
  {
    kind: "details", label: "Qué verificar", title: "Busca la convocatoria", keepFacts: true,
    facts: [{ label: "Tu distrito", text: "Confirma si hay una convocatoria de alquiler de emergencia en tu distrito. Revisa su plazo y requisitos.", icon: "info" }],
  },
];

type Article = {
  id: string;
  headline: string;
  intro: string;
  details: string;
  sections: { heading: string; paragraphs: string[] }[];
};

// These data points are tied to the specific published notices, including their qualifiers.
const editorialLeads: Record<string, Schedule | Comparison | Highlight> = {
  "1489187": {
    kind: "highlight", label: "Total en dos pagos", title: "El total del bono",
    value: "S/ 1 500", context: "Por pescador. Son dos pagos de S/750 cada uno.", icon: "bank",
  },
  "1488476": {
    kind: "highlight", label: "Hogares incluidos", title: "Cuántos hogares incluye el adelanto",
    value: "736 963 hogares",
    context: "El sexto pago de Juntos comenzó el 15 de diciembre de 2026 para hogares afiliados en pobreza o pobreza extrema.",
    icon: "id",
  },
  "1488109": {
    kind: "comparison", label: "Cambio de fecha", title: "Así cambió el pago de la ONP", sequence: true,
    items: [
      { label: "Fecha anterior", value: "15 dic. 2026", text: "Día que figuraba en el cronograma inicial." },
      { label: "Nueva fecha", value: "18 dic. 2026", text: "Pago para pensionistas del Decreto Ley 18846." },
    ],
  },
  "1485439": {
    kind: "comparison", label: "Dos apoyos", title: "Bonos distintos ante El Niño",
    items: [
      { label: "Bono preventivo", value: "S/ 200", text: "Por adulto elegible, según las condiciones anunciadas por el Midis." },
      { label: "Apoyo por daños", value: "S/ 500", text: "Por hogar con daños acreditados. El Midis anunció dos tramos." },
    ],
  },
  "1482577": {
    kind: "comparison", label: "Cómo se compone el pago", title: "Dos abonos en el operativo de Pensión 65",
    items: [
      { label: "Subvención regular", value: "S/ 350", text: "Pago bimestral del programa." },
      { label: "Bono extraordinario", value: "S/ 350", text: "Pago único anunciado para ese operativo." },
    ],
  },
  "1486876": {
    kind: "schedule", label: "Fechas de visita", title: "Pago de pensiones a domicilio",
    caption: "Operativo anunciado para Lima · diciembre de 2026",
    events: [
      { label: "Primera visita", value: "16 al 23 dic.", text: "Las fechas dependen del sector de Lima." },
      { label: "Segunda visita", value: "24 al 29 dic.", text: "Para pensionistas que no fueron ubicados." },
    ],
  },
  "1487706": {
    kind: "schedule", label: "Fechas de la beca", title: "Resultados y aceptación de la beca",
    caption: "Generación del Bicentenario · convocatoria extraordinaria 2026",
    events: [
      { label: "Resultados programados", value: "15 dic.", text: "Publicación de la lista de resultados." },
      { label: "Aceptación", value: "16 al 21 dic.", text: "Los seleccionados deben aceptar en el Sibec." },
    ],
  },
  "1485066": {
    kind: "highlight", label: "Fecha anunciada", title: "Preselección de Beca 18",
    value: "23 dic. 2026",
    context: "Pronabec anunció ese día para publicar la lista de preseleccionados de la convocatoria 2027.",
    icon: "calendar",
  },
  "1488758": {
    kind: "highlight", label: "Monto mensual", title: "Qué cubre el bono de alquiler",
    value: "S/ 500 al mes",
    context: "El bono de arrendamiento por emergencias se otorga por un máximo de dos años. El acceso depende de la convocatoria.",
    icon: "bank",
  },
  "1488255": {
    kind: "comparison", label: "Canales de atención", title: "Cómo consultar con la ONP",
    items: [
      { label: "Canal telefónico", value: "Por teléfono", text: "La ONP mantiene atención telefónica para consultas durante una contingencia.", icon: "phone" },
      { label: "Canal virtual", value: "Por internet", text: "Revisa las opciones virtuales de la ONP antes de ir al centro de Chiclayo.", icon: "web" },
    ],
  },
  "1485169": {
    kind: "highlight", label: "Pago autorizado", title: "Bono preventivo por El Niño",
    value: "S/ 200",
    context: "Pago único para adultos en pobreza o pobreza extrema que cumplan las condiciones de residencia y padrón.",
    icon: "bank",
  },
};

const months = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre";
const dates = new RegExp(`\\b(?:entre el \\d{1,2} y el \\d{1,2}|(?:del )?\\d{1,2}(?: al \\d{1,2})?) de (?:${months})(?: de 20\\d{2})?\\b`, "gi");
const dateChange = new RegExp(`\\b(?:pasó|movió|trasladó|postergó|reprogramó) del (\\d{1,2}) al (\\d{1,2}) de (${months})(?: de (20\\d{2}))?\\b`, "i");
const amounts = /(?:(?:hasta|más de|menos de|cerca de)\s+)?S\/\s*\d+(?:(?:[.,]\d+)|(?:[ \u00a0\u202f]\d{3}\b))*(?:\s+(?:millones|mil|mensuales))?/gi;
const people = /\b(?:(?:hasta|más de|menos de|cerca de)\s+)?\d+(?:(?:[.,]\d+)|(?:[ \u00a0\u202f]\d{3}\b))*(?:\s+(?:millones|mil))?\s+(?:hogares|familias|beneficiarios|pensionistas|estudiantes|postulantes)\b/gi;

function findLead(article: Article): Highlight | Comparison | undefined {
  const keyFacts = excerpts(article.intro + " " + article.details);
  if ([...article.headline.matchAll(people)].length === 1) {
    for (const sentence of keyFacts) {
      if (sentence.length > 155) continue;
      const recipients = [...sentence.matchAll(people)];
      if (recipients.length === 1) return {
        kind: "highlight", label: "Alcance del anuncio", title: "A quiénes alcanza la medida",
        value: recipients[0][0], context: sentence, icon: "id",
      };
    }
  }
  for (const sentence of keyFacts) {
    // Keep the complete sentence alongside any big number, including its scope and conditions.
    if (sentence.length > 155) continue;
    const moved = sentence.match(dateChange);
    if (moved) {
      const [, previous, next, month, year] = moved;
      const stamp = `${month.slice(0, 3)}.${year ? " " + year : ""}`;
      return {
        kind: "comparison",
        label: "Cambio de fecha",
        title: "Antes y después del cambio de fecha",
        sequence: true,
        items: [
          { label: "Fecha anterior", value: `${previous} ${stamp}`, text: "Fecha indicada antes del cambio." },
          { label: "Nueva fecha", value: `${next} ${stamp}`, text: sentence },
        ],
      };
    }
    const dateMatches = [...sentence.matchAll(dates)];
    const moneyMatches = [...sentence.matchAll(amounts)];
    if (dateMatches.length === 1 && /\b(?:desde|hasta|entre|empez|inici|public|cierr|program|termin)\w*/i.test(sentence)) {
      const value = dateMatches[0][0].trim();
      const period = /\b(?:al|entre)\b/i.test(value);
      return { kind: "highlight", label: period ? "Periodo anunciado" : "Fecha clave", title: period ? "Periodo anunciado" : "La fecha clave", value, context: sentence, icon: "calendar" };
    }
    if (moneyMatches.length === 1 && /\b(?:pago|bono|subsidio|monto|subvenci|financi)\w*/i.test(sentence)) {
      return { kind: "highlight", label: "Monto citado", title: "El monto en contexto", value: moneyMatches[0][0].trim(), context: sentence, icon: "bank" };
    }
  }
}

const audienceHeading = /a qui[eé]n|qui[eé]nes|requisitos?|elegib|condiciones|padr[oó]n|postulantes/i;
const practicalHeading = /plazo|fecha|consult|comprob|error|document|d[oó]nde|paso|evit|antes|revis/i;

export function sectionFacts(
  sections: Article["sections"],
  used: Set<string>,
): Fact[] {
  return sections.flatMap(({ heading, paragraphs }) => {
    const candidates = excerpts(paragraphs.join(" "));
    const sentence = candidates.find((text) => text.length <= 170 && !used.has(text)) ??
      candidates.find((text) => !used.has(text));
    if (!sentence) return [];
    used.add(sentence);
    return [{ label: compact(heading, 74), text: compact(sentence, 176), icon: "info" }];
  });
}

export function newsSlides(article: Article): NewsSlide[] {
  if (article.id === fenPreventive.id) return [
    { kind: "cover", label: "Resumen", title: fenPreventive.name + " de S/200", facts: [] },
    {
      kind: "highlight", label: "Beneficiarios", title: "Pagos por Yape e Interbank",
      value: "989 862", icon: "id",
      context: "Personas que recibirán el bono por estos dos canales. Los depósitos se hacen en distintas fechas.",
    },
    {
      kind: "eligibility", label: "Cómo consultar", title: "¿Te corresponde el bono?", keepFacts: true,
      facts: [
        { label: "Distrito", text: "Revisa si vives en uno de los 344 distritos priorizados.", icon: "web" },
        { label: "DNI", text: "Confirma en el portal oficial si figuras en el padrón.", icon: "id" },
      ],
    },
    {
      kind: "schedule", label: "Fechas de pago", title: "Cuándo se deposita el bono",
      caption: "Diciembre de 2026 y enero de 2027",
      events: [
        { label: "Yape", value: "776 631 personas", text: "Del 30 de diciembre al 6 de enero." },
        { label: "Interbank", value: "213 231 personas", text: "El 30 de diciembre y los días 4, 5, 6 y 7 de enero." },
      ],
    },
  ];
  if (article.id === "1491293") return pensionCalendar;
  // The amounts, dates and series come from this specific December report.
  if (article.id === "1489994") return fishermen;
  if (article.id === "1485833") return housingInspections;

  const fen = isFenReliefNotice(article.id);
  const fishingReport = article.id === "1489187";
  const lead: Schedule | Comparison | Highlight | undefined = fen ? {
    kind: "highlight",
    label: "Monto total",
    title: "El apoyo por hogar",
    value: "S/ 500",
    context: "Es un bono extraordinario por familia damnificada. Lo recibe su jefe de hogar.",
    icon: "bank",
  } : editorialLeads[article.id] ?? findLead(article);
  const context: Fact = { label: "Lo que informó la entidad", text: firstFact(article.details, 190), icon: "info" };
  const actions = excerpts([article.details, ...article.sections.flatMap(({ paragraphs }) => paragraphs)].join(" "))
    .filter((line) => /^(?:si\b.{0,100},\s*)?(?:consulta|revisa|verifica|confirma|acude|comprueba|registra|presenta|conserva|solicita|guarda|ingresa|contacta)\b/i.test(line))
    .filter((line) => line.length <= 156);
  const actionFacts = [...new Set(actions)].slice(0, 2).map((text, index): Fact => ({
    label: index === 0 ? "Recomendación" : "Ten en cuenta",
    text,
    icon: "check",
  }));
  const used = new Set([firstFact(article.intro, Infinity), firstFact(article.details, Infinity), ...actionFacts.map(({ text }) => text)]);
  if (lead?.kind === "highlight") used.add(lead.context);
  const facts = sectionFacts(article.sections, used);
  const cover: Standard = {
    kind: "cover",
    label: "Resumen",
    title: article.id === "1486876" ? "ONP programó pagos a domicilio en Lima" : article.headline,
    facts: fen ? [] : [{ label: "Qué pasó", text: article.id === "1486876"
      ? "El operativo del 16 al 29 de diciembre se programó para más de 10 mil pensionistas en Lima."
      : firstFact(article.intro), icon: "news" }],
  };
  const contextFacts = lead ? [] : facts.slice(0, 1);
  const second: NewsSlide = lead ?? {
    kind: "context",
    label: "Contexto",
    title: "El anuncio en contexto",
    facts: [context, ...contextFacts],
  };

  const remaining = facts.slice(contextFacts.length);
  const eligibility = remaining.filter(({ label }) => audienceHeading.test(label));
  const prefersEligibility = audienceHeading.test(article.headline);
  const useEligibility = eligibility.length > 0 && (prefersEligibility || !actionFacts.length);
  const thirdFacts = useEligibility
    ? eligibility.slice(0, 2)
    : actionFacts.length ? actionFacts : remaining.slice(0, 2);
  const third: Standard = fen ? {
    kind: "eligibility",
    label: "A quién aplica",
    title: "Qué debe cumplir el hogar",
    keepFacts: true,
    facts: [
      { label: "Jefe de hogar", text: "Debe ser mayor de edad y tener DNI.", icon: "id" },
      { label: "Daños registrados", text: "La familia debe figurar como damnificada en la EDAN.", icon: "check" },
    ],
  } : fishingReport ? {
    kind: "eligibility", label: "Requisitos de cobro", title: "Antes de ir al banco", keepFacts: true,
    facts: [
      { label: "Padrón oficial", text: "Confirma que figuras en la consulta del Ministerio de la Producción.", icon: "web" },
      { label: "DNI vigente", text: "Preséntalo en una agencia del Banco de la Nación.", icon: "id" },
    ],
  } : {
    kind: useEligibility ? "eligibility" : "steps",
    label: useEligibility ? "A quién aplica" : actionFacts.length ? "Qué hacer" : "Puntos clave",
    title: useEligibility ? "Quiénes deben revisarlo" : actionFacts.length ? "Qué puedes hacer" : "Qué tener en cuenta",
    facts: thirdFacts.length ? thirdFacts : [context],
  };
  const unused = remaining.filter((fact) => !thirdFacts.includes(fact));
  const additional = [...unused.filter(({ label }) => practicalHeading.test(label)), ...unused.filter(({ label }) => !practicalHeading.test(label))].slice(0, 2);
  const fourth: NewsSlide = fen ? {
    kind: "schedule",
    label: "Dos desembolsos",
    title: "Cómo se pagarán los S/500",
    caption: "Plazos anunciados por Pensión 65",
    events: [
      { label: "Primer pago", value: "S/ 300", text: "Una vez aprobado el padrón de beneficiarios." },
      { label: "Segundo pago", value: "S/ 200", text: "Hasta 30 días calendario después del primer pago." },
    ],
  } : {
    kind: "details",
    label: additional.some(({ label }) => practicalHeading.test(label)) ? "Qué verificar" : "Más detalles",
    title: "Qué más debes saber",
    facts: additional.length ? additional : [context],
  };
  if (fourth.kind === "details" && fishingReport) {
    fourth.label = "Fechas de cobro";
    fourth.title = "Cuándo cobrar";
    fourth.keepFacts = true;
    fourth.facts = [
      { label: "Segundo pago", text: "Desde el 15 de febrero de 2027.", icon: "calendar" },
      { label: "Fecha límite", text: "El cronograma permite cobrar ambos pagos hasta el 31 de marzo de 2027.", icon: "calendar" },
    ];
  }

  return lead?.kind === "comparison" && lead.sequence
    ? [second, cover, third, fourth]
    : [cover, second, third, fourth];
}

type Guide = {
  name: string;
  title: string;
  who: string;
  steps: string[];
  sections: { heading: string; paragraphs: string[] }[];
};

const guideSupport = new Map<string, { steps: Fact[]; check: Fact; audience?: Fact }>([
  ["Comedores populares", {
    audience: { label: "Beneficiarios", text: "Los comedores del Programa de Complementación Alimentaria preparan raciones para personas en situación de vulnerabilidad.", icon: "id" },
    steps: [
      { label: "Paso 1", text: "Pide en la municipalidad la lista de comedores activos cerca de tu domicilio.", icon: "check" },
      { label: "Paso 2", text: "Consulta al comedor si tiene cupos, cuál es su horario y si la ración tiene costo.", icon: "phone" },
    ],
    check: { label: "Si alguien no puede ir", text: "Pregunta al comedor si otra persona del hogar puede recoger la ración y qué debe presentar.", icon: "info" },
  }],
  ["Subsidio por lactancia", {
    steps: [
      { label: "Consulta por el pago", text: "Verifica si EsSalud ya registró el pago sin trámite.", icon: "check" },
      { label: "Si falta el registro", text: "Presenta el formulario 1040 y tu identificación ante EsSalud.", icon: "id" },
    ],
    check: { label: "Fecha límite", text: "Consulta a EsSalud por el plazo con la fecha de nacimiento. Si el parto fue múltiple, pregunta por la ampliación.", icon: "calendar" },
  }],
  ["SIS Gratuito", {
    steps: [
      { label: "Prepara tu documento", text: "Ten a mano tu DNI o carné de extranjería.", icon: "id" },
      { label: "Solicita la afiliación", text: "Completa el trámite en el canal oficial del Seguro Integral de Salud.", icon: "web" },
    ],
    check: { label: "Verifica tu afiliación", text: "El primer correo confirma que la solicitud está en trámite. Después consulta si tu seguro figura activo.", icon: "check" },
  }],
  ["SIS Para Todos", {
    steps: [
      { label: "Registra tu domicilio", text: "Ingresa al servicio con tu documento y usa la dirección donde vives.", icon: "id" },
      { label: "Ubica el centro de salud", text: "Cuando se confirme tu afiliación, consulta el establecimiento que te asignaron.", icon: "check" },
    ],
    check: { label: "Si te mudas", text: "Consulta al Seguro Integral de Salud cómo cambiar tu establecimiento de atención.", icon: "phone" },
  }],
  ["Pago de utilidades en el sector privado", {
    steps: [
      { label: "Consulta el cronograma", text: "Usa el último dígito del RUC de la empresa para ubicar el vencimiento en la Sunat.", icon: "calendar" },
      { label: "Revisa tu liquidación", text: "Pide al empleador la hoja donde figura cómo calculó tu pago.", icon: "check" },
    ],
    check: { label: "Si venció el plazo", text: "Si aún no recibes las utilidades que te corresponden, puedes denunciar el incumplimiento ante la Sunafil.", icon: "web" },
  }],
  ["Asistencia por orfandad", {
    steps: [
      { label: "Paso 1", text: "Verifica la inscripción de la defunción y si hay otra pensión por la misma causa.", icon: "id" },
      { label: "Paso 2", text: "Identifica a cada menor y adjunta los documentos de representación o cuidado.", icon: "check" },
      { label: "Paso 3", text: "Envía la solicitud al Inabif y guarda el número del expediente.", icon: "web" },
    ],
    check: { label: "Confirma cómo se cobra", text: "Si el Inabif aprueba el apoyo, consulta el documento y la modalidad de cobro asignados a cada menor.", icon: "bank" },
  }],
  ["Consulta del Sisfoh", {
    steps: [
      { label: "Paso 1", text: "En Consulta Mi Hogar, ingresa tu DNI y el código de la pantalla.", icon: "web" },
      { label: "Paso 2", text: "Ingresa el ubigeo de nacimiento y la fecha de emisión del DNI. Responde las preguntas sobre tu hogar.", icon: "id" },
      { label: "Paso 3", text: "Descarga la constancia con la clasificación de tu hogar.", icon: "check" },
    ],
    check: { label: "Antes de postular", text: "Revisa en las bases del bono o la beca qué clasificación exige y en qué fecha debe estar vigente.", icon: "calendar" },
  }],
]);

const fenDamageSteps: Fact[] = [
  { label: "Paso 1", text: "Reporta los daños a tu municipalidad y pregunta cómo se hará la evaluación.", icon: "check" },
  { label: "Paso 2", text: "Confirma que se registraron los daños de tu hogar. Revisa los avisos oficiales sobre la lista de damnificados.", icon: "id" },
  { label: "Paso 3", text: "Consulta el cronograma del Programa Pensión 65 antes de ir al banco.", icon: "calendar" },
];

export function guideSlides(guide: Guide): NewsSlide[] {
  const audience = excerpts(guide.who);
  const used = new Set([...audience, ...guide.steps.map((step) => firstFact(step, Infinity))]);
  const notes = sectionFacts(guide.sections, used);
  const steps = guide.steps.slice(0, 3).map((step, index): Fact => ({
    label: "Paso " + (index + 1), text: stepSummary(step), icon: "check",
  }));
  const followUp = guide.steps.slice(3, 5).map((step, index): Fact => ({
    label: "Paso " + (index + 4), text: stepSummary(step), icon: "check",
  }));
  const eligibility: Fact[] = [{ label: "Beneficiarios", text: firstFact(guide.who, 238), icon: "check" }];
  if (audience[1]) eligibility.push({ label: "Condiciones y alcance", text: compact(audience[1], 176), icon: "info" });
  const amount = [...guide.title.matchAll(amounts)];
  const metric: Highlight | undefined = amount.length === 1 ? {
    kind: "highlight", label: "Monto y alcance", title: "El monto y a quién corresponde",
    value: amount[0][0], context: guide.title, icon: "bank",
  } : undefined;
  const selectedNotes = notes.filter(({ label }) => practicalHeading.test(label));
  const additional = [...followUp, ...selectedNotes, ...notes.filter((fact) => !selectedNotes.includes(fact))].slice(0, 2);
  const support = guideSupport.get(guide.name);
  const audienceSlide: Standard = {
    kind: "eligibility", label: "A quién aplica", title: "Quién puede acceder",
    facts: support?.audience ? [support.audience] : eligibility,
  };
  const curatedSteps = support?.steps ?? (guide.name === "Bono FEN para damnificados" ? fenDamageSteps : undefined);
  return [
    {
      kind: "cover", label: "Resumen", title: guide.name,
      facts: [{ label: "De qué trata", text: guide.title, icon: "news" }],
    },
    support ? { ...audienceSlide, keepFacts: true } : metric ?? audienceSlide,
    {
      kind: "steps", label: "Pasos a seguir", title: "Cómo avanzar paso a paso",
      ...(curatedSteps ? { keepFacts: true, facts: curatedSteps } : { facts: steps.length ? steps : eligibility }),
    },
    support ? {
      kind: "details", label: "Qué verificar", title: "Qué conviene comprobar",
      keepFacts: true, facts: [support.check],
    } : metric ? audienceSlide : {
      kind: "details", label: followUp.length ? "Cómo continuar" : "Antes de seguir",
      title: followUp.length ? "Cómo continuar" : "Qué conviene comprobar",
      facts: additional.length ? additional : eligibility,
    },
  ];
}
