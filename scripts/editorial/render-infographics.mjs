import { mkdir, readFile, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { chromium } from "playwright";

const root = new URL("../../", import.meta.url);
const fontPath = "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2";
const dataUrl = (data, type) => `data:${type};base64,${Buffer.from(data).toString("base64")}`;

export async function renderInfographics(flyer, directory) {
  if (flyer.slides.length !== 4 || new Set(flyer.slides.map(({ kind }) => kind)).size !== 4)
    throw new Error("Cada publicación necesita cuatro formatos de infografía distintos.");

  const [source, artwork, font] = await Promise.all([
    readFile(new URL("src/editorial/draw-flyer.ts", root), "utf8"),
    readFile(new URL("public" + flyer.image, root)),
    readFile(new URL(fontPath, root)),
  ]);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const { width, height, images } = await page.evaluate(async ({ flyer, renderer, artwork, font }) => {
      const { drawInfographic, flyerWidth, flyerHeight } = await import(renderer);
      const face = new FontFace("DM Sans Variable", `url(${font})`, { weight: "100 1000" });
      const image = new Image();
      image.src = artwork;
      await Promise.all([face.load(), image.decode()]);
      document.fonts.add(face);

      const canvas = document.createElement("canvas");
      canvas.width = flyerWidth;
      canvas.height = flyerHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas no disponible.");
      const images = flyer.slides.map((slide) => {
        drawInfographic(context, flyer, image, slide);
        return canvas.toDataURL("image/png").split(",")[1];
      });
      return { width: flyerWidth, height: flyerHeight, images };
    }, {
      flyer,
      renderer: dataUrl(stripTypeScriptTypes(source), "text/javascript"),
      artwork: dataUrl(artwork, "image/webp"),
      font: dataUrl(font, "font/woff2"),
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
