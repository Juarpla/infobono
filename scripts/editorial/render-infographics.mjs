import { mkdir, readFile, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { chromium } from "playwright";
import { getFlyerPhoto } from "../../src/editorial/flyer-photo.ts";
import { presentFlyer } from "../../src/editorial/flyer-content.ts";

const root = new URL("../../", import.meta.url);
const fontPath = "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2";
const displayFontPath = "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2";
const dataUrl = (data, type) => `data:${type};base64,${Buffer.from(data).toString("base64")}`;

export async function renderInfographics(rawFlyer, directory, preparedPhoto, reviewImages) {
  const flyer = presentFlyer(rawFlyer);
  if (flyer.slides.length !== 4 || new Set(flyer.slides.map(({ kind }) => kind)).size !== 4)
    throw new Error("Cada publicación necesita cuatro formatos de infografía distintos.");

  const [source, artwork, font, display, photo, logo, stepsImage] = await Promise.all([
    readFile(new URL("src/editorial/draw-flyer.ts", root), "utf8"),
    readFile(new URL("public" + flyer.image, root)),
    readFile(new URL(fontPath, root)),
    readFile(new URL(displayFontPath, root)),
    preparedPhoto === undefined ? getFlyerPhoto(flyer.photo) : preparedPhoto,
    flyer.institution?.logo && readFile(new URL("public" + flyer.institution.logo, root)),
    flyer.stepArtwork && readFile(new URL("public" + flyer.stepArtwork, root)),
  ]);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const { width, height, images } = await page.evaluate(async ({ flyer, renderer, artwork, font, display, officialPhoto, logo, stepsImage }) => {
      const { drawInfographic, flyerWidth, flyerHeight, flyerSafeZone, flyerTypography, visibleFactLabel, minimumCoverImageHeight } = await import(renderer);
      const faces = [
        new FontFace("DM Sans Variable", `url(${font})`, { weight: "100 1000" }),
        new FontFace("Fraunces Variable", `url(${display})`, { weight: "100 900" }),
      ];
      const image = new Image();
      image.src = artwork;
      const loadImage = async (url) => {
        if (!url) return undefined;
        const asset = new Image();
        asset.src = url;
        await asset.decode();
        return asset;
      };
      const [photo, institutionLogo, stepArtwork] = await Promise.all([
        loadImage(officialPhoto).catch(() => undefined),
        loadImage(logo),
        loadImage(stepsImage),
        image.decode(),
        ...faces.map((face) => face.load()),
      ]);
      faces.forEach((face) => document.fonts.add(face));

      const canvas = document.createElement("canvas");
      canvas.width = flyerWidth;
      canvas.height = flyerHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas no disponible.");
      const fillText = context.fillText.bind(context);
      const stroke = context.stroke.bind(context);
      const drawImage = context.drawImage.bind(context);
      const fillRect = context.fillRect.bind(context);
      const arc = context.arc.bind(context);
      let textBoxes = [];
      let painted = [];
      let graphic = false;
      let picture = false;
      context.stroke = (...args) => {
        const y = context.getTransform().f;
        if (y >= 369 && y < 1222) graphic = true;
        stroke(...args);
      };
      context.drawImage = (asset, ...args) => {
        if (asset !== institutionLogo) graphic = picture = true;
        drawImage(asset, ...args);
      };
      context.fillRect = (x, y, width, height) => {
        const safeWidth = flyerSafeZone.right - flyerSafeZone.left;
        if (y >= 369 && ((width >= 20 && width <= safeWidth && height >= 10 && height <= 26) ||
          (width === safeWidth && height === 55))) graphic = true;
        fillRect(x, y, width, height);
      };
      context.arc = (x, y, radius, ...args) => {
        if (y >= 369 && radius >= 20) graphic = true;
        arc(x, y, radius, ...args);
      };
      context.fillText = (text, x, y, maxWidth) => {
        if (text.endsWith("…")) throw new Error(`Texto incompleto en la lámina: ${text}`);
        const metrics = context.measureText(text);
        const secondary = y < 352 || y > 1215 ||
          (x < 140 && /^\d+$/.test(text));
        const min = secondary ? flyerTypography.metadata : flyerTypography.body;
        const size = Number(context.font.match(/(\d+)px/)?.[1]);
        if (!Number.isFinite(size) || size < min || metrics.width > (maxWidth ?? Infinity) + 1)
          throw new Error(`Texto demasiado pequeño o comprimido: ${text}`);
        const box = {
          left: x,
          right: x + Math.min(metrics.width, maxWidth ?? Infinity),
          top: y - metrics.actualBoundingBoxAscent,
          bottom: y + metrics.actualBoundingBoxDescent,
        };
        if (box.left < flyerSafeZone.left || box.right > flyerSafeZone.right + 1 ||
          box.top < flyerSafeZone.top || box.bottom > flyerSafeZone.bottom) {
          throw new Error(`Texto fuera de la zona segura: ${text}`);
        }
        if (textBoxes.some((other) => box.left < other.right && box.right > other.left &&
          Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 3)) {
          throw new Error(`Dos bloques de texto se superponen: ${text}`);
        }
        textBoxes.push(box);
        painted.push(text);
        fillText(text, x, y, maxWidth);
      };
      const normalize = (text) => text.replace(/\s+/gu, " ").trim();
      const images = flyer.slides.map((slide, index) => {
        textBoxes = [];
        painted = [];
        graphic = false;
        picture = false;
        try {
          const { coverImageHeight, linkBounds } = drawInfographic(context, flyer, image, slide, photo, institutionLogo, stepArtwork);
          if (linkBounds.left < flyerSafeZone.left || linkBounds.right > flyerSafeZone.right ||
            linkBounds.top < flyerSafeZone.top || linkBounds.bottom > flyerSafeZone.bottom)
            throw new Error("El recuadro del enlace sale de la zona segura.");
          if (slide.kind === "cover" && (!picture || coverImageHeight < minimumCoverImageHeight))
            throw new Error("La portada necesita una foto o ilustración visible. Elige una variante con menos texto.");
          if (slide.kind === "steps" && stepArtwork && !picture)
            throw new Error("La ilustración de los pasos no cabe completa.");
          const expected = [slide.title, `${flyer.sourceShort ?? flyer.source} · ${flyer.date}`, flyer.link];
          if ("facts" in slide) {
            for (const fact of slide.facts) {
              expected.push(fact.text);
              if (slide.kind !== "cover") expected.push(visibleFactLabel(fact.label));
            }
          }
          if (slide.kind === "highlight") expected.push(slide.value, slide.context);
          if (slide.kind === "schedule" || slide.kind === "comparison") {
            for (const { label, value, text } of slide.kind === "schedule" ? slide.events : slide.items)
              expected.push(label, value, text);
            if (slide.kind === "schedule") expected.push(slide.caption, slide.deadline?.value ?? "");
          }
          if (slide.kind === "calendar-table") {
            expected.push(slide.groups.join(" "), ...slide.rows.map(({ month, days }) => [month, ...days].join(" ")));
          }
          if (slide.kind === "visit-windows")
            expected.push(...slide.rows.map(({ month, start, end }) => `${month} ${start}–${end}`));
          const visible = normalize(painted.join(" ")).replace(
            flyer.link.replace(/\/([^/]+)$/, "/ $1"), flyer.link,
          );
          const missing = expected.find((value) => !visible.includes(normalize(value)));
          if (missing) throw new Error(`Falta texto o una condición en el PNG: ${missing}`);
          if (!graphic) throw new Error("La lámina necesita un elemento gráfico relacionado con el contenido.");
        } catch (error) {
          throw new Error(`Lámina ${index + 1}: ${error.message}`);
        }
        return canvas.toDataURL("image/png").split(",")[1];
      });
      return { width: flyerWidth, height: flyerHeight, images };
    }, {
      flyer,
      renderer: dataUrl(stripTypeScriptTypes(source), "text/javascript"),
      artwork: dataUrl(artwork, "image/webp"),
      font: dataUrl(font, "font/woff2"),
      display: dataUrl(display, "font/woff2"),
      officialPhoto: photo && dataUrl(await photo.arrayBuffer(), photo.type),
      logo: logo && dataUrl(logo, "image/png"),
      stepsImage: stepsImage && dataUrl(stepsImage, "image/webp"),
    });

    if (width !== 1080 || height !== 1920 || new Set(images).size !== 4)
      throw new Error("Se esperaban cuatro PNG distintos de 1080 × 1920 px.");
    const buffers = images.map((image) => Buffer.from(image, "base64"));
    if (buffers.some((image) =>
      image.length < 24 || image.toString("ascii", 12, 16) !== "IHDR" ||
      image.readUInt32BE(16) !== width || image.readUInt32BE(20) !== height))
      throw new Error("PNG inválido.");

    if (reviewImages) await reviewImages(buffers);
    await mkdir(directory, { recursive: true });
    const prefix = "infobono-" + flyer.sharePath.slice(1).replace("/", "-");
    await Promise.all(buffers.map((image, index) =>
      writeFile(join(directory, `${prefix}-${index + 1}.png`), image),
    ));
  } finally {
    await browser.close();
  }
}
