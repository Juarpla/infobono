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
  const input = { headline: "Anuncio del programa", intro: "Resumen de la noticia", details,
    sections: Array.from({ length: 5 }, () => ({ title: "## Ámbito del programa", content: Array(5).fill(sentence).join("\n") })) };
  const fixed = normalizeDraft(input);
  assert.ok(newsDraft.safeParse(fixed).success);
  assert.equal(bodyParagraphs(fixed).join(" "), [input.intro, details, ...Array(25).fill(sentence)].join(" "));
  assert.deepEqual(normalizeDraft(fixed), fixed);
  assert.equal(meetsEditorialLength(fixed), false);
});

test("El rango de palabras es inclusivo y no se cuenta el título", () => {
  for (const count of [999, 1000, 1600, 1601]) {
    assert.equal(meetsEditorialLength({ headline: "Título largo", intro: "palabra ".repeat(count), details: "", sections: [] }),
      count >= 1000 && count <= 1600);
  }
});
