import type { Flyer } from "./flyer-content";
import type { Icon, NewsSlide } from "./infographics";

export const flyerWidth = 1080;
export const flyerHeight = 1920;
export const flyerSafeZone = { left: 104, right: 848, top: 276, bottom: 1390 };
const { left, right, top } = flyerSafeZone;
const width = right - left;
const nearWhite = "#fffaf0";
const gold = "#ffc552";
const sans = '"DM Sans Variable", sans-serif';
const serif = '"Fraunces Variable", Georgia, serif';
type Canvas = CanvasRenderingContext2D;
type Theme = Flyer["theme"];
type Facts = Extract<NewsSlide, { facts: unknown }>["facts"];

function font(ctx: Canvas, size: number, weight: number, family = sans) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function wrap(ctx: Canvas, text: string, measure: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > measure) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function paragraph(ctx: Canvas, value: string, x: number, y: number, measure: number, size: number,
  rows: number, weight: number, color: string, family = sans, min = 30, height = Infinity) {
  let lines: string[] = [];
  for (; size >= min; size--) {
    font(ctx, size, weight, family);
    lines = wrap(ctx, value, measure);
    if (lines.length <= rows && size + (lines.length - 1) * Math.round(size * 1.13) <= height) break;
  }
  size = Math.max(size, min);
  ctx.fillStyle = color;
  const gap = Math.round(size * 1.13);
  rows = Math.min(rows, Math.floor((height - size) / gap) + 1);
  lines.slice(0, rows).forEach((line, index) => {
    if (index === rows - 1 && lines.length > rows) {
      while (line && ctx.measureText(line + "…").width > measure) line = line.slice(0, -1);
      line = line.trimEnd() + "…";
    }
    ctx.fillText(line, x, y + size + index * gap, measure);
  });
  return y + size + Math.max(0, Math.min(lines.length, rows) - 1) * gap;
}

function rule(ctx: Canvas, x: number, y: number, end: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, end - x, 2);
}

function disc(ctx: Canvas, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

function shot(ctx: Canvas, photo: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
  const sw = photo.naturalWidth * scale;
  const sh = photo.naturalHeight * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(photo, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh);
  ctx.restore();
}

const symbols: Record<Icon, string> = {
  news: "M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5",
  calendar: "M4 6h16v14H4zM8 3v6m8-6v6M4 11h16m-11 4h2m2 0h2",
  check: "M6 12l4 4 8-9",
  id: "M3 5h18v14H3zM9 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6 16q3-3 6 0m2-6h4m-4 4h4",
  bank: "M3 9 12 4l9 5H3Zm2 9v-5m5 5v-5m4 5v-5m5 5v-5M3 21h18",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8v.2",
  phone: "M8 3H5a2 2 0 0 0-2 2 16 16 0 0 0 16 16 2 2 0 0 0 2-2v-3l-5-2-2 2a12 12 0 0 1-6-6l2-2-2-5Z",
  web: "M3 5h18v13H3zM3 8h18m-12 13h6m-3-3v3",
};

function glyph(ctx: Canvas, icon: Icon, x: number, y: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 1.65;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.stroke(new Path2D(symbols[icon]));
  ctx.restore();
}

function masthead(ctx: Canvas, index: number, theme: Theme, dark: boolean) {
  const text = dark ? nearWhite : theme.dark;
  ctx.save();
  ctx.translate(left + 2, top + 12);
  ctx.scale(1.28, 1.28);
  ctx.lineCap = "round";
  ctx.lineWidth = 2.8;
  ctx.fillStyle = ctx.strokeStyle = dark ? gold : theme.dark;
  ctx.stroke(new Path2D("M19 2v3M7 7l2.3 2.3M31 7l-2.3 2.3M2 18h3M33 18h3"));
  ctx.fill(new Path2D("M9 21a10 10 0 0 1 20 0Z"));
  ctx.strokeStyle = text;
  ctx.stroke(new Path2D("M2 24h34M8 30h22"));
  ctx.restore();
  paragraph(ctx, "Infobono", left + 63, top + 5, 270, 43, 1, 820, text);
  paragraph(ctx, `Lámina ${index + 1} de 4`, right - 206, top + 13, 206, 29, 1, 680, dark ? theme.bright : theme.dark, sans, 25);
  rule(ctx, left, 351, right, dark ? theme.bright : theme.dark);
}

function footer(ctx: Canvas, flyer: Flyer, dark: boolean) {
  const { theme } = flyer;
  const ink = dark ? nearWhite : theme.dark;
  rule(ctx, left, 1294, right, dark ? theme.bright : theme.dark);
  paragraph(ctx, `${flyer.source} · ${flyer.date}`, left, 1306, width, 28, 1, 650, ink, sans, 24);
  paragraph(ctx, flyer.link, left, 1338, width - 62, 39, 1, 800, ink);
  ctx.save();
  ctx.translate(right - 44, 1351);
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.strokeStyle = ink;
  ctx.stroke(new Path2D("M3 29 29 3M10 3h19v19"));
  ctx.restore();
}

function headline(ctx: Canvas, text: string, theme: Theme, dark: boolean) {
  return paragraph(ctx, text, left, 384, width, 77, 4, 735, dark ? nearWhite : theme.dark, serif, 48);
}

function newsCover(ctx: Canvas, slide: Extract<NewsSlide, { facts: unknown }>, image: HTMLImageElement, theme: Theme, officialPhoto: boolean) {
  const photoFirst = slide.coverMode === "image-first";
  const artBottom = photoFirst ? 600 : slide.facts.length > 1 ? 922 : 972;
  const titleBottom = paragraph(ctx, slide.title, left, photoFirst ? 651 : 375, width, photoFirst ? 64 : 77, 5, 745, theme.dark, serif, photoFirst ? 43 : 49);
  const artTop = photoFirst ? 375 : titleBottom + 30;
  shot(ctx, image, left, artTop, width, artBottom - artTop);
  if (!officialPhoto)
    paragraph(ctx, "Imagen ilustrativa", left, artBottom + 9, width, 25, 1, 620, theme.dark, sans, 25);
  let y = photoFirst ? titleBottom + 25 : artBottom + (officialPhoto ? 27 : 53);
  for (const fact of slide.facts) {
    const label = slide.facts.length > 1 ? `${fact.label}. ` : "";
    y = paragraph(ctx, label + fact.text, left, y, width, slide.facts.length > 1 ? 34 : 42,
      slide.facts.length > 1 ? 3 : 5, 590, theme.dark, sans, 32) + 19;
  }
}

function guideCover(ctx: Canvas, slide: Extract<NewsSlide, { facts: unknown }>, image: HTMLImageElement, theme: Theme) {
  if (slide.coverMode === "title-first") {
    const end = paragraph(ctx, slide.title, left, 380, width, 84, 4, 755, nearWhite, serif, 50);
    const artTop = end + 29;
    shot(ctx, image, left, artTop, width, 979 - artTop);
    paragraph(ctx, "Imagen ilustrativa", left, 989, width, 25, 1, 620, nearWhite, sans, 25);
    paragraph(ctx, slide.facts[0].text, left, 1042, width, 46, 4, 620, nearWhite, sans, 34);
    return;
  }
  shot(ctx, image, 0, 359, flyerWidth, 869);
  const shade = ctx.createLinearGradient(0, 359, 0, 1228);
  shade.addColorStop(0, "#10191500");
  shade.addColorStop(.37, "#10191505");
  shade.addColorStop(.54, "#081612d9");
  shade.addColorStop(1, "#081612fa");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 359, flyerWidth, 869);
  const end = paragraph(ctx, slide.title, left, 809, width, 86, 4, 760, nearWhite, serif, 54);
  paragraph(ctx, slide.facts[0].text, left, end + 35, width, 40, 4, 650, "#ffffff", sans, 34);
  paragraph(ctx, "Imagen ilustrativa", left, 1244, width, 25, 1, 620, nearWhite, sans, 25);
}

function brief(ctx: Canvas, facts: Facts, theme: Theme, y: number) {
  facts.forEach((fact, index) => {
    rule(ctx, left, y, right, index === 0 ? theme.dark : "#82988e");
    const heading = paragraph(ctx, fact.label, left, y + 17, width, 37, 2, 800, theme.dark, sans, 31);
    y = paragraph(ctx, fact.text, left, heading + 18, width, 43, 6, 535, theme.dark, sans, 32, 185) + 46;
  });
}

function actionList(ctx: Canvas, facts: Facts, theme: Theme, start: number, ordered: boolean) {
  const x = left + 99;
  const measure = right - x;
  let y = start;
  let previous = start;
  facts.forEach((fact, index) => {
    const namedStep = /^Paso \d+$/i.test(fact.label);
    if (ordered && index > 0) {
      ctx.fillStyle = theme.bright;
      ctx.fillRect(left + 32, previous + 70, 3, y - previous - 66);
    }
    disc(ctx, left + 34, y + 37, 33, ordered ? theme.bright : theme.dark);
    if (ordered) {
      paragraph(ctx, String(index + 1), left + 24, y + 15, 40, 37, 1, 830, theme.dark);
    } else {
      glyph(ctx, "check", left + 13, y + 16, 1.76, nearWhite);
    }
    const ink = ordered ? nearWhite : theme.dark;
    const heading = namedStep ? y - 16 : paragraph(ctx, fact.label, x, y, measure, 36, 2, 810, ink, sans, 32);
    previous = y;
    y = paragraph(ctx, fact.text, x, heading + 17, measure, 41, ordered ? 5 : 7, 535, ink, sans, 32) + (ordered ? 39 : 64);
  });
}

function detailList(ctx: Canvas, facts: Facts, theme: Theme, y: number) {
  facts.forEach((fact, index) => {
    const bandY = y;
    ctx.fillStyle = index === 0 ? theme.bright : theme.light;
    ctx.fillRect(0, bandY, flyerWidth, 283);
    const x = left + 77;
    glyph(ctx, fact.icon, left, bandY + 27, 2, theme.dark);
    const label = paragraph(ctx, fact.label, x, bandY + 17, right - x, 38, 2, 815, theme.dark, sans, 32);
    const bodyTop = label + 14;
    paragraph(ctx, fact.text, left, bodyTop, width, 40, 6, 545, theme.dark, sans, 31, bandY + 269 - bodyTop);
    y += 299;
  });
}

function highlight(ctx: Canvas, slide: Extract<NewsSlide, { kind: "highlight" }>, theme: Theme, y: number) {
  const monthly = /^(.*?)\s+(al mes|por mes|mensuales?)$/iu.exec(slide.value);
  const bandBottom = Math.min(y + 370, 1012);
  const valueTop = y + 105;
  const valueHeight = bandBottom - valueTop - (monthly ? 93 : 38);
  ctx.fillStyle = theme.bright;
  ctx.fillRect(0, y, flyerWidth, bandBottom - y);
  glyph(ctx, slide.icon, left, y + 32, 3.2, theme.dark);
  const valueBottom = paragraph(ctx, monthly?.[1] ?? slide.value, left, valueTop, width,
    135, monthly ? 1 : 2, 770, theme.dark, serif, 48, valueHeight);
  if (monthly) {
    paragraph(ctx, monthly[2], left, valueBottom + 9, width, 50, 1, 750, theme.dark);
  }
  const contextTop = bandBottom + 34;
  paragraph(ctx, slide.context, left, contextTop, width, 46, 6, 590, theme.dark, sans, 33, 1260 - contextTop);
}

function schedule(ctx: Canvas, slide: Extract<NewsSlide, { kind: "schedule" }>, theme: Theme, y: number) {
  const x = left + 72;
  const measure = right - x;
  const end = paragraph(ctx, slide.caption, left, y, width, 35, 2, 640, theme.bright, sans, 32);
  let row = end + 32;
  const top = row + 20;
  const nodes: number[] = [];
  for (const event of slide.events) {
    nodes.push(row + 19);
    const label = paragraph(ctx, event.label, x, row, measure, 33, 1, 780, nearWhite, sans, 28);
    const value = paragraph(ctx, event.value, x, label + 4, measure, 69, 1, 785, theme.bright, serif, 41);
    const notes = paragraph(ctx, event.text, x, value + 11, measure, 38, 3, 560, nearWhite, sans, 32);
    row = notes + 43;
  }
  ctx.fillStyle = theme.bright;
  ctx.fillRect(left + 15, top, 3, nodes[1] - nodes[0]);
  nodes.forEach((node) => disc(ctx, left + 16, node, 12, theme.bright));
  if (slide.deadline) {
    rule(ctx, left, row - 8, right, theme.bright);
    const label = paragraph(ctx, slide.deadline.label, left, row + 10, width, 29, 1, 660, nearWhite, sans, 25);
    paragraph(ctx, slide.deadline.value, left, label + 2, width, 51, 1, 780, theme.bright, serif, 36);
  }
}

function comparison(ctx: Canvas, slide: Extract<NewsSlide, { kind: "comparison" }>, theme: Theme, y: number) {
  if (slide.sequence) {
    slide.items.forEach((item, i) => {
      const row = y + i * 245;
      ctx.fillStyle = i ? theme.bright : theme.light;
      ctx.fillRect(0, row, flyerWidth, 223);
      const label = paragraph(ctx, item.label, left, row + 13, width, 34, 1, 810, theme.dark, sans, 28);
      const value = paragraph(ctx, item.value, left, label + 5, width, 73, 1, 760, theme.dark, serif, 45);
      paragraph(ctx, item.text, left, value + 7, width, 35, 3, 535, theme.dark, sans, 30);
    });
    return;
  }

  const col = (width - 38) / 2;
  slide.items.forEach((item, index) => {
    const x = left + index * (col + 38);
    rule(ctx, x, y, x + col, index === 0 ? theme.dark : "#8b5e53");
    glyph(ctx, item.icon ?? "bank", x, y + 24, 2.8, theme.dark);
    const label = paragraph(ctx, item.label, x, y + 113, col, 35, 2, 780, theme.dark, sans, 30);
    const value = paragraph(ctx, item.value, x, label + 24, col, 66, 3, 760, theme.dark, serif, 44);
    paragraph(ctx, item.text, x, value + 29, col, 39, 7, 545, theme.dark, sans, 31);
  });
}

const count = new Intl.NumberFormat("es-PE");

function results(ctx: Canvas, slide: Extract<NewsSlide, { kind: "results" }>, theme: Theme, y: number) {
  const complete = slide.daily.reduce((sum, n) => sum + n, 0);
  const ratio = complete / slide.total;
  const value = paragraph(ctx, count.format(complete), left, y, 350, 93, 1, 790, theme.dark, serif, 64);
  paragraph(ctx, `personas cobraron de ${count.format(slide.total)} registradas`, left + 355, y + 16, width - 355, 31, 3, 680, theme.dark);
  ctx.fillStyle = theme.bright;
  ctx.fillRect(left, value + 21, width, 19);
  ctx.fillStyle = theme.dark;
  ctx.fillRect(left, value + 21, width * ratio, 19);
  const row = value + 58;
  rule(ctx, left, row, right, theme.dark);
  slide.daily.forEach((value, index) => {
    const x = left + index * (width / 3);
    paragraph(ctx, `Día ${index + 1}`, x, row + 14, 200, 28, 1, 660, theme.dark);
    paragraph(ctx, count.format(value), x, row + 46, 220, 47, 1, 790, theme.dark, serif);
  });
  const ranks = row + 130;
  paragraph(ctx, "Cobros por región al tercer día", left, ranks, width, 38, 1, 770, theme.dark);
  const max = Math.max(...slide.regions.map(({ value }) => value));
  slide.regions.forEach(({ name, value }, index) => {
    const start = ranks + 62 + index * 55;
    paragraph(ctx, name, left, start, 160, 30, 1, 730, theme.dark);
    ctx.fillStyle = index === 0 ? theme.dark : "#58909d";
    ctx.fillRect(left + 166, start + 14, 410 * value / max, 18);
    paragraph(ctx, count.format(value), left + 626, start, 118, 29, 1, 730, theme.dark, sans, 27);
  });
}

export function drawInfographic(
  ctx: Canvas,
  flyer: Flyer,
  image: HTMLImageElement,
  slide: NewsSlide,
  photo?: HTMLImageElement,
) {
  const theme = flyer.theme;
  const dark = slide.kind === "schedule" || slide.kind === "steps" || (slide.kind === "cover" && flyer.type === "Guía");
  ctx.fillStyle = dark ? theme.dark : theme.light;
  ctx.fillRect(0, 0, flyerWidth, flyerHeight);
  masthead(ctx, flyer.slides.indexOf(slide), theme, dark);
  if (slide.kind === "cover") {
    if (flyer.type === "Noticia") newsCover(ctx, slide, photo ?? image, theme, Boolean(photo) && !flyer.photoIllustrative);
    else guideCover(ctx, slide, image, theme);
  } else {
    const end = headline(ctx, slide.title, theme, dark);
    const y = end + 44;
    switch (slide.kind) {
      case "schedule": schedule(ctx, slide, theme, y); break;
      case "highlight": highlight(ctx, slide, theme, y); break;
      case "comparison": comparison(ctx, slide, theme, y); break;
      case "results": results(ctx, slide, theme, y - 17); break;
      case "context": brief(ctx, slide.facts, theme, y + 10); break;
      case "steps": actionList(ctx, slide.facts, theme, y, true); break;
      case "eligibility": actionList(ctx, slide.facts, theme, y, false); break;
      case "details": detailList(ctx, slide.facts, theme, y); break;
    }
  }
  footer(ctx, flyer, dark);
}
