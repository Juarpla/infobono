import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "cheerio";
import sharp from "sharp";
import { firstAvailablePhoto, photoCandidates } from "../scripts/editorial/source-photo.mjs";
import { newsSubmission } from "../src/editorial/publication.mjs";
import { photoPublisher, sourcePhoto } from "../src/editorial/source-photo.mjs";
import { newsImage } from "../src/editorial/visuals.ts";
import { buildFlyerBrief } from "../src/editorial/flyer-brief.ts";
import { prepareCover } from "../scripts/editorial/cover-art.mjs";

const article = "https://andina.pe/agencia/noticia-bono-preventivo-1105606.aspx";
const original = "https://portal.andina.pe/EDPfotografia3/Thumbnail/2026/12/30/001344025W.webp";
const alternative = original.replace("W.webp", "M.webp");
const peruano = "https://elperuano.pe/fotografia/thumbnail/2026/12/30/000404832M.jpg";
const tv = "/sites/default/files/styles/noticia/public/web/noticias/imagen/2026-12-30/UIT.jpg?itok=O_Nx64eh";
const gob = "https://cdn.www.gob.pe/uploads/document/file/123/noticia.jpeg";
const congreso = "https://comunicaciones.congreso.gob.pe/wpuploads/2026/12/nota.jpg";

test("Portada de la fuente primero, sin mezclar titulares relacionados", () => {
  const $ = load(`<meta property="og:image" content="${original}">
    <meta name="twitter:image" content="${original}">
    <div class="fotoposicion"><img src="${alternative}"></div>`);
  assert.deepEqual(photoCandidates($, article, "andina"), [original, alternative]);
  const page = load(`<main><img src="${tv}"><img src="${tv.replace("/noticia/", "/ultimas_noticias/")}"></main>`);
  assert.deepEqual(photoCandidates(page, "https://www.tvperu.gob.pe/noticias/economia/uit", "tvperu"),
    ["https://www.tvperu.gob.pe" + tv]);
  const structured = load(`<script type="application/ld+json">{"@type":"NewsArticle","image":{"url":"${congreso}"}}</script>`);
  assert.deepEqual(photoCandidates(structured, "https://comunicaciones.congreso.gob.pe/", "congreso"), [congreso]);
  assert.deepEqual(photoCandidates(load(""), "https://www.gob.pe/", "gob", gob), [gob]);
});

test("La API acepta únicamente fotos del medio correspondiente o una portada pendiente", () => {
  const text = "Información de la fuente original";
  const data = { headline: text, intro: text, details: text, source: article,
    date: "2026-12-30", agency: "Andina", sourceTitle: text,
    sections: Array(5).fill({ heading: text, paragraphs: [text] }) };
  for (const image of [original, ""]) assert.ok(newsSubmission.safeParse({ ...data, image }).success);
  assert.equal(newsSubmission.safeParse({ ...data, image: peruano }).success, false);
  assert.equal(photoPublisher(peruano), "elperuano");
  for (const url of [original.replace("https:", "http:"), original.replace("portal.", "user@portal."),
    original.replace(".pe/", ".pe.example.org/"), original.replace("W.webp", "W.svg"),
    original + "?url=bad", "https://elperuano.pe/logo.png"]) assert.equal(photoPublisher(url), null);
});

test("Se intenta otra foto ante errores y se usa la ilustración si no hay ninguna", async (t) => {
  const bytes = await sharp({ create: { width: 32, height: 18, channels: 3, background: "#eee" } }).webp().toBuffer();
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, "manual");
    if (url === original) return new Response("no disponible", { status: 403 });
    return new Response(url === alternative ? bytes : "html", { headers: { "Content-Type": "image/webp" } });
  });
  assert.equal(await firstAvailablePhoto([original, alternative]), alternative);
  assert.deepEqual(calls, [original, alternative]);
  assert.equal(await firstAvailablePhoto([peruano]), "");
  assert.equal(newsImage({ image: "", share_code: "ejemplo" }), "/n/ejemplo/foto");
  assert.equal(newsImage({ image: "", share_code: "m2bkcugebe9" }), original);
  assert.equal(sourcePhoto("m2bkcugebe9", alternative), alternative);
});

test("Un fallo de revisión de Agnes no sustituye una foto disponible", async (t) => {
  const bytes = await sharp({ create: { width: 64, height: 36, channels: 3, background: "#eee" } }).webp().toBuffer();
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    return url === original ? new Response(bytes, { headers: { "Content-Type": "image/webp" } }) : new Response("", {status: 503});
  });
  const result = await prepareCover({ type: "Noticia", photo: original, title: "Prueba" });
  assert.equal(result.cover.mode, "official");
  assert.equal(calls.some(url => url.includes("images/generations")), false);
});

test("Las láminas de Andina recuperan la foto sin cambiar las selecciones editoriales", async () => {
  const story = {
    id: "andina-1105606", headline: "Bono preventivo del MEF", agency: "Andina", date: "2026-12-30",
    intro: "La entidad informó los detalles del beneficio.", details: "Consulta los detalles publicados.",
    sections: [{ heading: "Información adicional", paragraphs: ["Revisa los requisitos del beneficio."] }],
    image: "",
  };
  const { flyer, groups } = await buildFlyerBrief("n", "m2bkcugebe9", story);
  assert.equal(flyer.photo, original);
  assert.equal(groups.length, 4);
  const updated = await buildFlyerBrief("n", "m2bkcugebe9", { ...story, image: alternative });
  assert.equal(updated.flyer.photo, alternative);
  assert.deepEqual(updated.groups, groups);
});
