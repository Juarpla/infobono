import assert from "node:assert/strict";
import test from "node:test";
import { contextPlan } from "../scripts/editorial/news-context.mjs";
import { normalizeDraft } from "../scripts/editorial/news-format.mjs";
import { newsDraft, meetsEditorialLength, bodyParagraphs } from "../src/editorial/publication.mjs";

test("El Niño no asigna automáticamente el bono del Midis a agricultura", () => {
  const plan = contextPlan({ agencyId: "midagri", title: "MIDAGRI anuncia bono, créditos, maquinaria y combustible para proteger la agricultura de Piura ante el fenómeno El Niño" });
  assert.match(plan.query, /midagri.*agricultores.*piura/i);
  assert.doesNotMatch(plan.query, /200|preventivo/);
  assert.equal(plan.score({ title: "Pago del bono extraordinario FEN de S/200 en Piura" }), 0);
  const local = plan.score({ title: "Créditos para agricultores de Piura" });
  assert.ok(local > plan.score({ title: "Créditos para productores agrícolas de Tumbes" }));
});

test("Sectores y programas conservan su identidad y se excluyen montos ajenos", () => {
  for (const [title, agency] of [
    ["Bono FEN para pescadores de Tumbes", "produce"],
    ["Bono de alquiler para damnificados de El Niño", "vivienda"],
    ["Resultados de Beca 18", "pronabec"], ["Calendario de pensiones ONP", "onp"],
    ["Reparto de utilidades", "sunafil"],
  ]) assert.equal(contextPlan({ title }).agency, agency);
  assert.doesNotMatch(contextPlan({ title: "Nuevo bono FEN anunciado" }).query, /200|500/);
  const plan = contextPlan({ title: "Bono extraordinario FEN de S/ 200" });
  assert.ok(plan.score({ title: "Se paga el bono FEN de S/200" }));
  assert.equal(plan.score({ title: "Bono extraordinario FEN de S/500" }), 0);
  assert.equal(plan.score({ title: "Bono FEN para pescadores de S/200" }), 0);
});

test("Reorganizar el formato mantiene las frases completas y las cifras", () => {
  const sentence = "Se revisó el registro de 42 solicitudes en el distrito.";
  const details = (sentence + " ").repeat(22).trim();
  const facts = ["Uno", "Dos", "Tres", "Cuatro", "Cinco"].map(label => label + ". " + sentence);
  const input = { headline: "Anuncio del programa", intro: "Resumen de la noticia", details,
    sections: Array.from({ length: 5 }, () => ({ title: "## Ámbito del programa", content: facts.join("\n") })) };
  const fixed = normalizeDraft(input);
  assert.ok(newsDraft.safeParse(fixed).success);
  assert.equal(bodyParagraphs(fixed).join(" "), [input.intro, details, ...Array(5).fill(facts).flat()].join(" "));
  assert.deepEqual(normalizeDraft(fixed), fixed);
  assert.equal(meetsEditorialLength(fixed), false);
});

test("El rango de palabras es inclusivo y no se cuenta el título", () => {
  for (const count of [999, 1000, 1600, 1601]) {
    assert.equal(meetsEditorialLength({ headline: "Título largo", intro: "palabra ".repeat(count), details: "", sections: [] }),
      count >= 1000 && count <= 1600);
  }
});

test("Se elimina un párrafo idéntico y se conserva una cifra diferente para auditoría", () => {
  const original = "El primer grupo incluye a 500 personas.";
  const different = "El primer grupo incluye a 501 personas.";
  const draft = { sections: [{ heading: "Alcance del pago", paragraphs: [original, original, different] }] };
  assert.deepEqual(normalizeDraft(draft).sections[0].paragraphs, [original, different]);
  assert.equal(draft.sections[0].paragraphs.length, 3);
});

test("Dos coberturas del mismo balance comparten una sola consulta de Apify", () => {
  const first = contextPlan({ title: "MTPE presenta resultados de una gestión basada en el diálogo" });
  const second = contextPlan({ title: "Ministerio de Trabajo presenta resultados de gestión y apoyo a trabajadores" });
  assert.equal(first.query, second.query);
});

test("El balance de acuerdos del MTPE puede aparecer con una cifra aproximada en otro medio", async () => {
  const { sameNews } = await import("../scripts/editorial/news-queue.mjs");
  const a = { id: "a", date: "2026-12-28", title: "Ministerio de Trabajo fortalece la concertación laboral y alcanza acuerdos en beneficio de cerca de 69 mil trabajadores" };
  const b = { id: "b", date: "2026-12-29", title: "El MTPE alcanza acuerdos en beneficio de 68,995 trabajadores" };
  assert.equal(sameNews(a, b), true);
  assert.equal(sameNews(a, { ...b, title: "El MTPE alcanza acuerdos para 55,000 trabajadores" }), false);
});
