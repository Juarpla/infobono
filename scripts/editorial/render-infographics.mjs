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

export async function renderInfographics(rawFlyer, directory, preparedPhoto) {
  const flyer = presentFlyer(rawFlyer);
  if (flyer.slides.length !== 4 || new Set(flyer.slides.map(({ kind }) => kind)).size !== 4)
    throw new Error("Cada publicación necesita cuatro formatos de infografía distintos.");

  const [source, artwork, font, display, photo, logo] = await Promise.all([
    readFile(new URL("src/editorial/draw-flyer.ts", root), "utf8"),
    readFile(new URL("public" + flyer.image, root)),
    readFile(new URL(fontPath, root)),
    readFile(new URL(displayFontPath, root)),
    preparedPhoto === undefined ? getFlyerPhoto(flyer.photo) : preparedPhoto,
    flyer.institution?.logo && readFile(new URL("public" + flyer.institution.logo, root)),
  ]);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const { width, height, images } = await page.evaluate(async ({ flyer, renderer, artwork, font, display, officialPhoto, logo }) => {
      const { drawInfographic, flyerWidth, flyerHeight, flyerSafeZone, flyerTypography } = await import(renderer);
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
      const [photo, institutionLogo] = await Promise.all([
        loadImage(officialPhoto).catch(() => undefined),
        loadImage(logo),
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
      let textBoxes = [];
      context.fillText = (text, x, y, maxWidth) => {
        if (text.endsWith("…")) throw new Error(`Texto incompleto en la lámina: ${text}`);
        const metrics = context.measureText(text);
        const secondary = y < 352 || y > 1215 || text === "Imagen ilustrativa" ||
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
        fillText(text, x, y, maxWidth);
      };
      const images = flyer.slides.map((slide, index) => {
        textBoxes = [];
        try {
          drawInfographic(context, flyer, image, slide, photo, institutionLogo);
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
    });

    if (width !== 1080 || height !== 1920 || new Set(images).size !== 4)
      throw new Error("Se esperaban cuatro PNG distintos de 1080 × 1920 px.");
    const buffers = images.map((image) => Buffer.from(image, "base64"));
    if (buffers.some((image) =>
      image.length < 24 || image.toString("ascii", 12, 16) !== "IHDR" ||
      image.readUInt32BE(16) !== width || image.readUInt32BE(20) !== height))
      throw new Error("PNG inválido.");

    await mkdir(directory, { recursive: true });
    const prefix = "infobono-" + flyer.sharePath.slice(1).replace("/", "-");
    await Promise.all(buffers.map((image, index) =>
      writeFile(join(directory, `${prefix}-${index + 1}.png`), image),
    ));
  } finally {
    await browser.close();
  }
}
