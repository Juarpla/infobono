import test from "node:test";
import assert from "node:assert/strict";
import { newsHeadline, newsIntro } from "../src/editorial/fen-relief.mjs";
import { applyFlyerSelection, buildFlyerBrief } from "../src/editorial/flyer-brief.ts";
import { editorialCover, presentFlyer } from "../src/editorial/flyer-content.ts";

const headline = "Pensión 65: Bono FEN de S/200 se abona por Yape e Interbank hasta el 7 de enero";
const intro = "El programa Pensión 65 confirmó que 989 862 personas recibirán el Bono Extraordinario FEN de S/200. Los depósitos son progresivos.";

test("El bono preventivo se distingue del programa que lo administra", async () => {
  const article = {
    id: "1493458", date: "2026-12-30", agency: "Midis", headline, intro,
    image: "https://cdn.www.gob.pe/uploads/document/file/11206141/fen.jpeg",
    details: "", sections: [],
  };
  const brief = await buildFlyerBrief("n", "w0cy", article);
  const selected = applyFlyerSelection(brief, ["1b", "2a", "3a", "4a"]);
  for (const draft of [brief.flyer, selected]) {
    const flyer = presentFlyer(editorialCover(draft));
    assert.equal(flyer.title, newsHeadline("w0cy", headline));
    assert.equal(flyer.slides[0].title, "Bono del Fenómeno del Niño (FEN) de S/200");
    assert.equal(flyer.institution.logo, "/media/instituciones/midis.png");
    assert.equal(flyer.photo, article.image);
    assert.doesNotMatch(JSON.stringify(flyer), /Pensión 65/);
    assert.match(flyer.summary, /Los depósitos son progresivos\.$/);
    const [yape, bank] = flyer.slides[3].events;
    assert.equal(yape.label, "Yape");
    assert.match(yape.text, /6 de enero/);
    assert.equal(bank.label, "Interbank");
    assert.match(bank.text, /7 de enero/);
  }
  assert.equal(newsHeadline("otra", headline), headline);
  assert.equal(newsIntro("otra", intro), intro);
});
