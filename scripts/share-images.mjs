import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const output = new URL("../public/compartir/", import.meta.url);
const guides = JSON.parse(
  await readFile(new URL("../src/guides.json", import.meta.url), "utf8"),
);
const colors = {
  Dinero: "#a9e7c8",
  Educación: "#badbff",
  Vivienda: "#ffd7ac",
  Alquiler: "#e5cdff",
  Alimentación: "#ffbfb7",
  Energía: "#ffda77",
  Salud: "#a8e4e4",
  Trámites: "#cbd6fc",
};
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function wrap(text, limit) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + word.length + 1 > limit) {
      lines.push(line);
      line = word;
    } else {
      line += (line ? " " : "") + word;
    }
  }
  return [...lines, line];
}
function textLines(lines, x, y, size, color, weight) {
  return lines
    .map(
      (line, i) =>
        '<text x="' +
        x +
        '" y="' +
        (y + i * (size + 13)) +
        '" fill="' +
        color +
        '" font-size="' +
        size +
        '" font-weight="' +
        weight +
        '">' +
        escape(line) +
        "</text>",
    )
    .join("");
}
const headline = {
  id: "infobono",
  name: "Bonos y beneficios del Perú",
  title: "Encuentra programas, requisitos y fuentes oficiales",
  category: "PERÚ",
};
await mkdir(output, { recursive: true });
for (const card of [headline, ...guides]) {
  const accent = colors[card.category] || "#ffda77";
  const lines = wrap(card.name, 22);
  const titleSize = lines.length > 2 ? 60 : 70;
  const subtitleY = 317 + (lines.length - 1) * (titleSize + 13);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">' +
    '<rect width="1200" height="630" fill="#103e38"/>' +
    '<circle cx="1027" cy="295" r="169" fill="' +
    accent +
    '"/>' +
    '<path d="M906 324h242M933 347h188" stroke="#103e38" stroke-width="13" stroke-linecap="round"/>' +
    '<path d="M971 299a56 56 0 1 1 112 0z" fill="#103e38"/>' +
    '<path d="M1027 204v18M954 230l13 13m133-13-13 13" stroke="#103e38" stroke-width="10" stroke-linecap="round"/>' +
    '<path d="M72 535h1056" stroke="#49766c" stroke-width="2"/>' +
    '<g font-family="sans-serif">' +
    textLines(["Infobono"], 72, 92, 42, "#ffffff", 700) +
    textLines([card.category.toUpperCase()], 72, 164, 23, accent, 700) +
    textLines(lines, 72, 249, titleSize, "#ffffff", 700) +
    textLines(wrap(card.title, 50), 72, subtitleY, 29, "#daf2e9", 400) +
    textLines(["infobono.com"], 72, 586, 25, "#ffffff", 600) +
    "</g></svg>";
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(fileURLToPath(new URL(card.id + ".jpg", output)));
}
