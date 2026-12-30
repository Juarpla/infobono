import assert from "node:assert/strict";
import test from "node:test";
import { writeNews } from "../scripts/editorial/write-news.mjs";

const primary = { title: "Pago para 337 mil personas", date: "2026-12-27", body: "Abonos en cuenta." };
const sources = [primary, { title: "Pago para 989 mil personas", date: "2026-12-30", body: "Otra modalidad." }];
const draft = {
  headline: primary.title, intro: "Novedades de hoy", details: "Información publicada recientemente",
  sections: Array(7).fill({ heading: "Acceso y novedades", paragraphs: ["Inicio", "Desarrollo", "Conclusión"].map(label => label + " " + "palabra ".repeat(53)) }),
};
const retry = article => writeNews({
  primary, sources, pending: { status: "media", draft: article }, today: "2026-12-30",
  maxCorrections: 0, retries: [],
});

test("El titular no puede tomar la cifra de otro grupo de pago", async t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw Error("No se esperaba una petición"); });
  const result = await retry({ ...draft, headline: sources[1].title });
  assert.equal(result.status, "numbers");
  assert.equal(network.mock.callCount(), 0);
});

test("Tras un fallo de láminas se audita el borrador guardado sin redactarlo de nuevo", async t => {
  const previous = process.env.AGNES_API_KEY;
  process.env.AGNES_API_KEY = "test";
  t.after(() => {
    if (previous === undefined) delete process.env.AGNES_API_KEY;
    else process.env.AGNES_API_KEY = previous;
  });
  const network = t.mock.method(globalThis, "fetch", async (_, options) => {
    const { messages } = JSON.parse(options.body);
    const input = JSON.parse(messages[1].content);
    assert.equal(input.mainStory.title, primary.title);
    assert.equal(input.draft.headline, draft.headline);
    return Response.json({ choices: [{ message: { content: '{"approved":true}' } }] });
  });
  const result = await retry(draft);
  assert.equal(result.draft.headline, draft.headline);
  assert.equal(network.mock.callCount(), 1);
});

test("Agnes revisa el formato reparado antes de autorizar la publicación", async t => {
  const previous = process.env.AGNES_API_KEY;
  process.env.AGNES_API_KEY = "test";
  t.after(() => {
    if (previous === undefined) delete process.env.AGNES_API_KEY;
    else process.env.AGNES_API_KEY = previous;
  });
  const network = t.mock.method(globalThis, "fetch", async (_, options) => {
    const input = JSON.parse(JSON.parse(options.body).messages[1].content);
    assert.equal(input.draft.sections[0].heading, "Acceso y novedades");
    assert.equal(input.draft.sections[0].paragraphs.length, 3);
    return Response.json({ choices: [{ message: { content: JSON.stringify({
      approved: false, findings: ["No está documentado."],
    }) } }] });
  });
  const result = await writeNews({ primary, sources, maxCorrections: 0, retries: [],
    reviewedDraft: { ...draft, sections: draft.sections.map(({heading, paragraphs}) =>
      ({ title: heading, content: paragraphs.join("\n") })) } });
  assert.equal(result.status, "audit");
  assert.equal(result.draft, undefined);
  assert.equal(network.mock.callCount(), 1);
});
