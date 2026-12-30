import { readFileSync } from "node:fs";
import { newsDraft, bodyParagraphs, meetsEditorialLength, wordCount } from "../../src/editorial/publication.mjs";
import { institutionWritingRule } from "../../src/editorial/institutions.mjs";
import { auditPrompt, numberCorrections } from "./check-draft.mjs";
import { normalizeDraft } from "./news-format.mjs";
import { normalize } from "./sources.mjs";
import { agnes } from "./agnes.mjs";
import { retryTransient } from "./retry.mjs";

export const newsModel = "agnes-3.0-flash";
const skill = readFileSync(new URL("../../.agents/skills/infobono-noticias/SKILL.md", import.meta.url), "utf8")
  .split("---\n").at(-1).trim();
const instructions = skill + "\n" + institutionWritingRule;
const write = instructions + `
Entrega el objeto completo {"headline":"titular","intro":"resumen","details":"hechos","sections":[{"heading":"encabezado","paragraphs":["párrafo","párrafo","párrafo"]}]}.
Usa texto plano sin enlaces. Intro hasta 500, details hasta 750.
Para la portada usa un titular directo de hasta 85 caracteres y una primera oración breve. Escribe entre 5 y 7 secciones distintas con encabezados de 12 a 130 caracteres. Para una noticia breve usa 5 secciones de 3 párrafos de unas 70 palabras. Para una completa, 7 secciones con 3 párrafos de unas 55 palabras.
Cuerpo obligatorio de 1000 a 1600 palabras, sin contar títulos. Apunta a 1100–1300. Usa solo cifras presentes en las fuentes.`;
const repair = instructions + `
El borrador contiene campos identificados por clave. Devuelve solo un objeto JSON plano con las claves exactas que cambias y su texto completo corregido.
Ejemplo de formato {"intro":"Resumen corregido","s2p1":"Párrafo completo corregido"}.
Respeta las claves del borrador. Omite los campos que ya están bien. Para eliminar un párrafo problemático devuelve su clave con texto vacío. Si una sección entera se repite, vacía sus párrafos y conserva al menos cinco secciones.
Corrige cada aparición del error. Conserva los datos verificados y la extensión. No agregues información nueva al reparar un error factual.`;

const expand = instructions + `
Amplía el borrador solo con información útil de las fuentes que aún no se ha explicado.
Devuelve únicamente las nuevas secciones en {"append":[{"heading":"encabezado","paragraphs":["párrafo completo","otro párrafo completo"]}]}.
Cada encabezado usa de 12 a 130 caracteres. Cada sección lleva tres párrafos de unas 60 palabras. Respeta la cantidad de secciones solicitada.`;

async function request(prompt, data, tokens, stage, retries, isValid) {
  return retryTransient(async attempt => {
    const model = attempt === 1 ? newsModel : "agnes-2.5-flash";
    const response = await agnes(prompt, data, tokens, model);
    if (!isValid(response)) {
      if (attempt === 1) {
        retries.push(stage + " · Respuesta incompleta. Se usó agnes-2.5-flash.");
        const fallback = await agnes(prompt, data, tokens, "agnes-2.5-flash");
        if (isValid(fallback)) return fallback;
      }
      throw new Error(stage + " · Agnes no devolvió una respuesta válida.");
    }
    return response;
  }, reason => retries.push(stage + " · " + reason), 2);
}

function fieldsOf(draft) {
  const { headline, intro, details } = draft;
  const fields = { headline, intro, details };
  draft.sections.forEach(({ heading, paragraphs }, i) => {
    fields[`s${i}`] = heading;
    paragraphs.forEach((paragraph, j) => { fields[`s${i}p${j}`] = paragraph; });
  });
  return fields;
}

async function fixDraft(draft, feedback, retries) {
  const words = wordCount(draft);
  const fields = fieldsOf(draft);
  if ((draft.sections.length < 5 || (words < 1000 && feedback.problems.length === 1)) && draft.sections.length < 12) {
    const count = Math.min(12 - draft.sections.length, Math.max(5 - draft.sections.length, Math.ceil((1150 - words) / 180)));
    const changes = await request(expand, { ...feedback, fields, count }, 9000, "Ampliación", retries,
      value => value?.skip === true || (Array.isArray(value?.append) && value.append.length > 0));
    if (changes.skip === true) return changes;
    return { ...draft, sections: [...draft.sections, ...changes.append.slice(0, count)] };
  }
  const changes = await request(repair, { ...feedback, fields, words }, 9000, "Corrección", retries,
    value => value?.skip === true || Object.keys(fields).some(key => typeof value?.[key] === "string" && value[key] !== fields[key]));
  if (changes.skip === true) return changes;
  const field = key => typeof changes[key] === "string" ? changes[key].trim() : fields[key];
  return {
    headline: field("headline"), intro: field("intro"), details: field("details"),
    sections: draft.sections.map((section, i) => ({
      heading: field(`s${i}`),
      paragraphs: section.paragraphs.map((_, j) => field(`s${i}p${j}`)).filter(Boolean),
    })).filter(section => section.paragraphs.length),
  };
}

function validate(raw, sources, correction, primary) {
  const parsed = newsDraft.safeParse(correction && raw
    ? { ...raw, headline: correction.headline, details: correction.details }
    : raw);
  if (!parsed.success) {
    if (Array.isArray(raw?.sections) && raw.sections.length > 0 && raw.sections.length < 5 &&
        parsed.error.issues.every(issue => issue.code === "too_small" && issue.path.join(".") === "sections")) {
      return { draft: raw, status: "format", reason: "El borrador quedó incompleto.",
        findings: ["Añade las secciones que faltan para completar la noticia."] };
    }
    const fields = { headline: "titular", intro: "introducción", details: "detalles", sections: "secciones" };
    const problems = parsed.error.issues;
    const labels = new Set(problems.map(({ path }) => fields[path[0]] ?? "estructura"));
    return {
      status: "format", reason: "Revisar el formato de " + [...labels].join(", ") + ".",
      findings: problems.slice(0, 6).map(issue => (issue.path.join(".") || "JSON") + " · " + issue.message),
    };
  }
  const draft = parsed.data;
  const findings = numberCorrections(fieldsOf(draft), sources);
  if (primary) {
    for (const issue of numberCorrections({ headline: draft.headline }, [primary])) {
      if (!findings.includes(issue)) findings.push(issue + " El titular solo puede usar cifras de la noticia principal.");
    }
  }
  const hasUnsupportedNumbers = findings.length > 0;
  if (correction && /\b(?:10|diez)\s+(?:\(10\)\s+)?dias habiles\b/.test(normalize(bodyParagraphs(draft).join(" "))))
    findings.push("El decreto no fija diez días hábiles para el primer desembolso. Elimina ese plazo.");
  if (!meetsEditorialLength(draft)) {
    const words = wordCount(draft);
    const change = words < 1000 ? "Añade" : "Recorta";
    findings.push(`El texto tiene ${words} palabras. ${change} unas ${Math.abs(1200 - words)} para llegar a 1200.`);
  }
  if (!findings.length) return { draft };
  return { draft, status: hasUnsupportedNumbers ? "numbers" : meetsEditorialLength(draft) ? "audit" : "length",
    reason: findings[0], findings };
}

export async function writeNews({ sources, today, correction, reviewedDraft, maxCorrections, retries, pending, primary, checkpoint }) {
  const evidence = { today, sources };
  if (correction) evidence.priority = "Prevalece el artículo 7 del decreto. El primer desembolso depende de aprobar el padrón. Omite el plazo de diez días hábiles.";
  const object = value => value && typeof value === "object" && !Array.isArray(value);
  if (primary) {
    evidence.mainStory = { title: primary.title, date: primary.date, url: primary.url };
    evidence.focus = "El titular y la entrada deben contar el hecho de mainStory, con su grupo, fecha y canal. Los demás comunicados solo aportan contexto atribuido. No cambies de noticia ni mezcles etapas de una convocatoria. Si hay diferentes cortes de un padrón, atribuye cada cifra a su fecha u omite el dato secundario.";
  }
  let prompt = write;
  const input = { ...evidence };
  if (pending) {
    prompt += `\nSegunda edición. Contrasta la fuente principal con los documentos complementarios. Replantea la noticia alrededor de un hecho comprobable. Usa los antecedentes verificados para explicar la entidad o cómo se ejecutó un apoyo similar, siempre en una sección separada con entidad y fecha. Nunca traslades sus condiciones al caso actual.
El borrador previo y los errores solo orientan la revisión. Nunca son evidencia. Resuelve los errores, conserva datos verificados y devuelve la nota completa. Si falta un dato secundario, acota el titular y explica solo la etapa conocida.`;
    input.previousDraft = pending.draft;
    input.previousIssues = pending.findings;
    prompt += "\nSi una observación anterior es errónea, descártala y comprueba directamente las fuentes. No rechaces la nota por un fallo anterior.";
  }
  // Una incidencia posterior a la revisión no obliga a volver a escribir la nota.
  // Se conservan todas las validaciones y una auditoría con las fuentes actualizadas.
  const resume = ["media", "publication", "audit", "length", "format"].includes(pending?.status) &&
    newsDraft.safeParse(normalizeDraft(pending.draft)).success
    ? pending.draft : undefined;
  let raw = reviewedDraft ?? resume ?? await request(prompt, input, 14000, "Redacción", retries, object);
  let failure;
  for (let round = 0; round <= maxCorrections; round++) {
    if (raw?.skip === true) {
      const reason = typeof raw.reason === "string" ? raw.reason : "La evidencia es insuficiente para explicar el hecho central.";
      return failure ? { ...failure, findings: [...failure.findings, reason] } : { status: "skip", reason };
    }
    const normalized = normalizeDraft(raw);
    if (JSON.stringify(normalized) !== JSON.stringify(raw)) {
      retries.push("Formato ajustado por código. Se mantienen los controles y la auditoría de Agnes.");
      raw = normalized;
    }
    if (checkpoint) checkpoint.draft = raw;
    const result = validate(raw, sources, correction, correction ? undefined : primary);
    if (!result.status) {
      const audit = await request(auditPrompt + "\nComprueba que cada antecedente se atribuya con fecha y entidad, sin trasladar sus condiciones a la noticia. Si hay mainStory, rechaza cualquier sustitución del hecho central por el de otra fuente. Resume el primer hallazgo en 160 caracteres. Identifica el campo o sección y qué contradice la evidencia.",
        { ...evidence, draft: result.draft }, 9000, "Auditoría", retries,
        value => typeof value?.approved === "boolean" && (value.approved ||
          (Array.isArray(value.findings) && value.findings.some(f => typeof f === "string" && f.trim()))));
      if (audit.approved) return { draft: result.draft, corrections: round };
      result.status = "audit";
      result.reason = "El borrador contiene afirmaciones sin respaldo.";
      result.findings = audit.findings.filter(f => typeof f === "string" && f.trim()).slice(0, 5);
    }
    const { draft, ...problem } = result;
    failure = problem;
    if (round === maxCorrections) return failure;
    retries.push(`Corrección ${round + 1} · ${problem.findings[0].slice(0, 240)}`);
    const feedback = { ...evidence, problems: problem.findings };
    if (!draft) {
      raw = await request(write + "\nGenera una versión completa corrigiendo los problemas indicados.",
        { ...feedback, previousDraft: raw }, 14000, "Reescritura", retries, object);
      continue;
    }
    const fixed = await fixDraft(draft, feedback, retries);
    if (fixed.skip === true) {
      if (round + 1 < maxCorrections) {
        raw = await request(write + "\nReplantea la estructura desde las fuentes. Resuelve los errores indicados sin copiar el borrador anterior.",
          feedback, 14000, "Nueva redacción", retries, object);
        continue;
      }
      return { ...problem, findings: [...problem.findings, fixed.reason] };
    }
    const adjusted = normalizeDraft(fixed);
    const check = newsDraft.safeParse(adjusted);
    if (!check.success && !check.error.issues.every(issue => issue.path.join(".") === "sections" && issue.code === "too_small")) {
      retries.push("Se descartó el ajuste inválido y se solicitó una versión completa.");
      raw = await request(write + "\nReorganiza la nota completa. Suprime contenido duplicado y mantén el hecho principal.",
        { ...feedback, previousDraft: draft }, 14000, "Reestructuración", retries, object);
      continue;
    }
    raw = check.success ? check.data : adjusted;
  }
}
