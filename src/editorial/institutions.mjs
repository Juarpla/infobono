// Institutional artwork from Gob.pe, Convocatoria Juntos and Somos Pronabec.
const institutions = [
  { label: "Programa Juntos", aliases: ["Juntos"], logo: "juntos" },
  { label: "Programa Pensión 65", aliases: ["Pensión 65", "Pension 65"], logo: "pension-65" },
  { label: "Programa Contigo", aliases: ["Contigo"], logo: "contigo" },
  { label: "Programa Cuna Más", aliases: ["Cuna Más", "Programa Nacional Cuna Más"], logo: "cuna-mas" },
  { label: "Programa para el Bienestar Familiar", aliases: ["Inabif", "Programa Integral Nacional para el Bienestar Familiar"], logo: "inabif" },
  { label: "Ministerio de Vivienda", shortLabel: "MVCS", aliases: ["Vivienda", "MVCS", "Ministerio de Vivienda, Construcción y Saneamiento"] },
  { label: "Ministerio de Desarrollo e Inclusión Social", aliases: ["Midis"], logo: "midis" },
  { label: "Ministerio de la Producción", aliases: ["Produce"] },
  { label: "Ministerio de Energía y Minas", aliases: ["Minem"], logo: "minem" },
  { label: "Ministerio de Economía y Finanzas", aliases: ["MEF"] },
  { label: "Ministerio de Trabajo y Promoción del Empleo", aliases: ["MTPE", "Ministerio de Trabajo"] },
  { label: "Ministerio de Educación", aliases: ["Minedu"] },
  { label: "Ministerio de Salud", aliases: ["Minsa"] },
  { label: "Oficina de Normalización Previsional", aliases: ["ONP"], logo: "onp" },
  { label: "Programa Nacional de Becas", aliases: ["Pronabec", "Programa Nacional de Becas y Crédito Educativo"], logo: "pronabec" },
  { label: "Superintendencia de Fiscalización Laboral", aliases: ["Sunafil", "Superintendencia Nacional de Fiscalización Laboral"], logo: "sunafil" },
  { label: "Seguro Social de Salud", aliases: ["EsSalud"], logo: "essalud" },
  { label: "Seguro Integral de Salud", aliases: ["SIS"], logo: "sis" },
  { label: "Fondo de Inclusión Social Energético", aliases: ["FISE"] },
  { label: "Organismo de Focalización e Información Social", aliases: ["OFIS"] },
];

const aliasKey = (value) => value.normalize("NFC").trim().toLocaleLowerCase("es-PE");
const byName = new Map(institutions.flatMap((entry) =>
  [entry.label, ...entry.aliases].map((name) => [aliasKey(name), entry]),
));
const publishers = new Set(["andina", "el peruano", "tvperú noticias"]);

export function institutionLabel(agency) {
  return byName.get(aliasKey(agency))?.label ?? agency;
}

export function shortInstitutionLabel(agency) {
  const institution = byName.get(aliasKey(agency));
  return institution?.shortLabel ?? institution?.aliases[0] ?? agency;
}

// These are capitalized references in editorial copy. Ordinary nouns and verbs
// such as “vivienda”, “produce” and sentence-initial “Juntos” can have other meanings.
const actingVerb = "(?:adelant[óa]|anunci[óa]|aprobó|aprueba|comunic[óa]|confirm[óa]|destin[óa]|desplazó|eval[uú][óa]|gestion[óa]|habilit[óa]|inform[óa]|inici[óa]|inspeccion[óa]|ofrece|pag[óa]|public[óa]|recuerda|refuerza|report[óa]|supervisa|transfiere|verific[óa])";
const actor = new RegExp(`(?<!Programa )(?<!programa )(?<!Ministerio de )\\b(Juntos|Contigo|Vivienda|Produce)(?=\\s+${actingVerb}(?!\\p{L})|:)`, "gu");
const namedProgram = /(?<![\p{L}])programa (Juntos|Contigo|Pensión 65|Cuna Más)\b/giu;
const socialReference = /\b(de|a|por|en|con|para|y|o) (Juntos|Contigo|Pensión 65|Cuna Más)\b/gu;
const ministryReference = /\b(aviso|comunicado|consulta|cronograma|equipo|instrucciones|informe|nota|padrón|personal|resolución|portal|fuente|visita|evaluación) de (Vivienda|Produce)\b/gu;

export function nameInstitutions(text, prose = false) {
  if (/^(?:Juntos|Contigo)$/.test(text)) return institutionLabel(text);
  return text
    .replace(actor, (name, _, offset) => {
      const previous = text.slice(0, offset);
      const article = !previous || /[.!?]\s+$/.test(previous) ? "El " : "el ";
      return (prose && !/\b(?:el|al|del) $/i.test(previous) ? article : "") + institutionLabel(name);
    })
    .replace(ministryReference, (_, noun, name) => `${noun} del ${institutionLabel(name)}`)
    .replace(namedProgram, (_, name) => institutionLabel(name))
    .replace(socialReference, (_, preposition, name) => {
      const connector = { de: "del", a: "al", en: "en el", por: "por el", con: "con el", para: "para el", y: "y el", o: "o el" };
      return `${connector[preposition] ?? preposition} ${institutionLabel(name)}`;
    })
    .replace(/(?<!Programa )\b(?:Pensión 65|Cuna Más)\b/gu, (name) => institutionLabel(name));
}

const formalNames = [
  ["ONP", "Oficina de Normalización Previsional"],
  ["Pronabec", "Programa Nacional de Becas y Crédito Educativo"],
  ["Midis", "Ministerio de Desarrollo e Inclusión Social"],
  ["MEF", "Ministerio de Economía y Finanzas"],
  ["MTPE", "Ministerio de Trabajo y Promoción del Empleo"],
  ["Minem", "Ministerio de Energía y Minas"],
  ["Minedu", "Ministerio de Educación"],
  ["Minsa", "Ministerio de Salud"],
  ["Sunafil", "Superintendencia Nacional de Fiscalización Laboral"],
  ["SIS", "Seguro Integral de Salud"],
  ["EsSalud", "Seguro Social de Salud"],
  ["Inabif", "Programa Integral Nacional para el Bienestar Familiar"],
  ["FISE", "Fondo de Inclusión Social Energético"],
  ["OFIS", "Organismo de Focalización e Información Social"],
];

export function nameNewsIntro(text) {
  return formalNames.reduce((intro, [alias, full]) => {
    if (intro.includes(full)) return intro;
    const pattern = new RegExp(`\\b(?:(del|al|el|la) )?${alias}\\b(?!\\s*\\))`, "i");
    return intro.replace(pattern, (match, article, offset) => {
      const feminine = /^(Oficina|Superintendencia)/.test(full);
      const atStart = offset === 0 || /[.!?]\s+$/.test(intro.slice(0, offset));
      if (!article && !atStart) return `${alias} (${full})`;
      let prefix = article ? article.toLowerCase() : "";
      if (prefix === "la" || prefix === "el") prefix = feminine ? "la" : "el";
      if (feminine && prefix === "del") prefix = "de la";
      if (feminine && prefix === "al") prefix = "a la";
      if (!prefix) prefix = feminine ? "la" : "el";
      if (atStart || article && /^[A-ZÁÉÍÓÚ]/.test(match))
        prefix = prefix[0].toUpperCase() + prefix.slice(1);
      return `${prefix} ${full} (${alias})`;
    });
  }, nameInstitutions(text, true));
}

export function infographicInstitution(agency, headline) {
  const title = nameInstitutions(headline);
  const known = byName.get(aliasKey(agency));
  // Give the programme in the headline precedence over its parent ministry.
  const programme = institutions.slice(0, 4).find(({ label, aliases }) =>
    title.includes(label) || aliases.some((name) => title === name),
  );
  const subject = institutions.find(({ label, aliases }) =>
    title.includes(label) ||
    [label, ...aliases].some((name) => title.startsWith(name + " ") || title.startsWith(name + ":")),
  );
  const entry = programme ?? (known || !publishers.has(aliasKey(agency)) ? known : subject);
  return entry ? {
    label: entry.label,
    logo: entry.logo ? `/media/instituciones/${entry.logo}.png` : undefined,
  } : undefined;
}

export const institutionWritingRule = `Identifica a la entidad o al programa en la primera mención, incluso en titulares cuando el nombre corto sea ambiguo. Escribe Programa Juntos, Programa Pensión 65, Programa Contigo, Ministerio de Vivienda y Ministerio de la Producción. Para una sigla, da el nombre completo y la sigla entre paréntesis la primera vez en el cuerpo. Distingue la entidad que ejecuta el beneficio de la institución o el medio que publicó la fuente.`;
