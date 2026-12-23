import type { Flyer } from "./flyer-content";
import type { NewsSlide } from "./infographics";

export const flyerWidth = 1080;
export const flyerHeight = 1920;
export const flyerSafeZone = { left: 104, right: 848, top: 276, bottom: 1390 };
export const flyerTypography = { body: 54, metadata: 42, mobileWidth: 360 };
const contentBottom = 1190;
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
  const words = text.trim().replace(/S\/\s+(?=\d)/g, "S/\u00a0").split(/[^\S\u00a0]+/);
  for (const word of words) {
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

function textLayout(ctx: Canvas, value: string, measure: number, size: number, weight: number,
  family: string, min: number, height: number, rows: number) {
  for (let px = size; px >= min; px--) {
    font(ctx, px, weight, family);
    const lines = wrap(ctx, value, measure);
    const gap = Math.round(px * 1.12);
    const fullHeight = px + Math.max(0, lines.length - 1) * gap;
    if (lines.length <= rows && fullHeight <= height &&
      lines.every((line) => ctx.measureText(line).width <= measure)) {
      return { lines, gap, size: px, height: lines.length ? fullHeight : 0 };
    }
  }
  return null;
}

function paragraph(ctx: Canvas, value: string, x: number, y: number, measure: number, size: number,
  rows: number, weight: number, color: string, family = sans, min = flyerTypography.body, height = Infinity) {
  const layout = textLayout(ctx, value, measure, size, weight, family, min, height, rows);
  if (!layout) throw new Error(`El texto necesita otra distribución: ${value}`);
  ctx.fillStyle = color;
  layout.lines.forEach((line, index) => ctx.fillText(line, x, y + layout.size + index * layout.gap));
  return y + layout.height;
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

function masthead(ctx: Canvas, index: number, theme: Theme, dark: boolean, institutionLogo?: HTMLImageElement) {
  const ink = dark ? nearWhite : theme.dark;
  ctx.save();
  ctx.translate(left + 2, top + 12);
  ctx.scale(1.3, 1.3);
  ctx.lineCap = "round";
  ctx.lineWidth = 2.8;
  ctx.fillStyle = ctx.strokeStyle = dark ? gold : theme.dark;
  ctx.stroke(new Path2D("M19 2v3M7 7l2.3 2.3M31 7l-2.3 2.3M2 18h3M33 18h3"));
  ctx.fill(new Path2D("M9 21a10 10 0 0 1 20 0Z"));
  ctx.strokeStyle = ink;
  ctx.stroke(new Path2D("M2 24h34M8 30h22"));
  ctx.restore();
  paragraph(ctx, "Infobono", left + 65, top + 5, 340, 49, 1, 820, ink, sans, flyerTypography.metadata);
  paragraph(ctx, `${index + 1} de 4`, right - 158, top + 11, 158, 42, 1, 690, ink, sans, flyerTypography.metadata);
  if (institutionLogo) {
    const badge = { x: 393, y: top + 1, maxWidth: 280, height: 70 };
    const scale = Math.min((badge.maxWidth - 16) / institutionLogo.naturalWidth,
      (badge.height - 6) / institutionLogo.naturalHeight);
    const logoWidth = institutionLogo.naturalWidth * scale;
    const logoHeight = institutionLogo.naturalHeight * scale;
    const badgeWidth = logoWidth + 16;
    const badgeLeft = badge.x + (badge.maxWidth - badgeWidth) / 2;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(badgeLeft, badge.y, badgeWidth, badge.height, 9);
    ctx.fill();
    ctx.drawImage(institutionLogo, badgeLeft + 8,
      badge.y + (badge.height - logoHeight) / 2, logoWidth, logoHeight);
  }
  rule(ctx, left, 351, right, dark ? theme.bright : theme.dark);
}

function footer(ctx: Canvas, flyer: Flyer, dark: boolean) {
  const ink = dark ? nearWhite : flyer.theme.dark;
  rule(ctx, left, 1214, right, dark ? flyer.theme.bright : flyer.theme.dark);
  paragraph(ctx, `${flyer.source} · ${flyer.date}`, left, 1227, width, 42, 2, 640, ink, sans, flyerTypography.metadata);
  paragraph(ctx, flyer.link, left, 1319, width, 54, 1, 800, ink, sans, flyerTypography.metadata);
}

function headline(ctx: Canvas, text: string, theme: Theme, dark: boolean) {
  return paragraph(ctx, text, left, 379, width, 79, 6, 735, dark ? nearWhite : theme.dark, serif, 60, 455);
}

function cover(ctx: Canvas, flyer: Flyer, slide: Extract<NewsSlide, { facts: unknown }>, image: HTMLImageElement, official: boolean) {
  const dark = flyer.type === "Guía";
  const ink = dark ? nearWhite : flyer.theme.dark;
  const text = slide.facts.map((fact, index) => index === 0 && slide.facts.length > 1
    ? `${fact.label}. ${fact.text}` : fact.text).join(" ");
  const isImageFirst = slide.coverMode === "image-first" || (dark && slide.coverMode !== "title-first");
  // Reserve room for the full headline before choosing the size of its supporting text.
  const minimumTitle = textLayout(ctx, slide.title, width, 60, 745, serif, 60, 465, 7);
  if (!minimumTitle) throw new Error("La portada requiere un titular más breve.");
  const note = text ? textLayout(ctx, text, width, 58, 560, sans, flyerTypography.body,
    contentBottom - 398 - minimumTitle.height, 10) : null;
  const title = textLayout(ctx, slide.title, width, 74, 745, serif, 60,
    Math.min(465, contentBottom - 398 - (note?.height ?? 0)), 7) ?? minimumTitle;
  const descriptionSpace = official ? 0 : 55;
  const photoHeight = Math.min(375, contentBottom - 375 - title.height - (note?.height ?? 0) - descriptionSpace - 90);
  const showPhoto = photoHeight >= 140;
  let y = 375;
  const placeImage = () => {
    shot(ctx, image, left, y, width, photoHeight);
    y += photoHeight;
    if (!official) {
      y = paragraph(ctx, "Imagen ilustrativa", left, y + 4, width, 42, 1, 650, ink, sans, flyerTypography.metadata);
    }
    y += 24;
  };
  if (showPhoto && isImageFirst) placeImage();
  y = paragraph(ctx, slide.title, left, y, width, title.size, 7, 745, ink, serif, 60) + 20;
  if (showPhoto && !isImageFirst) placeImage();
  if (note) paragraph(ctx, text, left, y, width, note.size, 10, 560, ink, sans, flyerTypography.body, contentBottom - y);
}

function factList(ctx: Canvas, facts: Facts, theme: Theme, y: number, kind: "context" | "steps" | "eligibility" | "details") {
  const dark = kind === "steps";
  const ink = dark ? nearWhite : theme.dark;
  const skipGeneric = /^(?:lo que informó la entidad|qué debes saber|recomendación|ten en cuenta|beneficiarios|paso \d+)$/i;
  const numbered = dark;
  const x = numbered ? left + 78 : left;
  const measure = right - x;
  for (const [index, fact] of facts.entries()) {
    const label = skipGeneric.test(fact.label) ? "" : fact.label;
    const note = textLayout(ctx, fact.text, measure, 61, 560, sans, flyerTypography.body, contentBottom - y, 10);
    if (!note) {
      if (!index) throw new Error("El dato principal necesita un resumen completo y más breve.");
      break;
    }
    const title = label ? textLayout(ctx, label, measure, 56, 820, sans, flyerTypography.body, 135, 2) : null;
    const keepTitle = title && title.height + 17 + note.height <= contentBottom - y;
    const span = note.height + (keepTitle ? title.height + 17 : 0);
    if (kind === "details" && !index) {
      ctx.fillStyle = theme.bright;
      ctx.fillRect(0, y - 16, flyerWidth, span + 42);
    } else if (index && !numbered) {
      rule(ctx, left, y - 16, right, theme.dark);
    }
    if (numbered) {
      disc(ctx, left + 27, y + 31, 27, theme.bright);
      paragraph(ctx, String(index + 1), left + 15, y + 4, 38, 42, 1, 820, theme.dark, sans, flyerTypography.metadata);
    }
    if (keepTitle) y = paragraph(ctx, label, x, y, measure, title.size, 2, 820, ink) + 17;
    y = paragraph(ctx, fact.text, x, y, measure, note.size, 10, 560, ink) + 52;
  }
}

function highlight(ctx: Canvas, slide: Extract<NewsSlide, { kind: "highlight" }>, theme: Theme, y: number) {
  const cadence = /^(.*?)\s+(al mes|por mes|mensuales?)$/iu.exec(slide.value);
  const note = textLayout(ctx, slide.context, width, 58, 580, sans, flyerTypography.body, 550, 9);
  if (!note) throw new Error("La cifra necesita una explicación completa y más breve.");
  const value = cadence?.[1] ?? slide.value;
  const budget = Math.min(255, contentBottom - y - note.height - (cadence ? 179 : 116));
  const emphasis = textLayout(ctx, value, width, 137, 775, serif, 64, budget, 2);
  if (!emphasis) throw new Error("La cifra debe presentarse en una forma más breve.");
  const bandHeight = emphasis.height + (cadence ? 131 : 70);
  ctx.fillStyle = theme.bright;
  ctx.fillRect(0, y, flyerWidth, bandHeight);
  const bottom = paragraph(ctx, value, left, y + 28, width, emphasis.size, 2, 775, theme.dark, serif, 64);
  if (cadence) paragraph(ctx, cadence[2], left, bottom + 13, width, 57, 1, 740, theme.dark);
  paragraph(ctx, slide.context, left, y + bandHeight + 33, width, note.size, 9, 580, theme.dark);
}

function milestones(
  ctx: Canvas,
  title: string,
  events: Extract<NewsSlide, { kind: "comparison" }>["items"],
  theme: Theme,
  dark: boolean,
  deadline?: { label: string; value: string },
) {
  const ink = dark ? nearWhite : theme.dark;
  const bottom = deadline ? contentBottom - 137 : contentBottom;
  const rows = events.map((event) => {
    const label = `${event.label} · ${event.value}`;
    const heading = textLayout(ctx, label, width, 56, 800, sans, flyerTypography.body, Infinity, 4);
    const note = textLayout(ctx, event.text, width, 54, 550, sans, flyerTypography.body, Infinity, 5);
    if (!heading || !note) throw new Error(`El texto necesita otra distribución: ${label}`);
    return { label, heading, note, text: event.text };
  });
  const rowHeight = rows.reduce((height, row) => height + row.heading.height + row.note.height + 34, 0);
  let y = paragraph(ctx, title, left, 379, width, 70, 4, 735, ink, serif, 60,
    bottom - 379 - 38 - rowHeight + 25) + 38;
  for (const [index, event] of rows.entries()) {
    if (!index || !dark) rule(ctx, left, y - 8, right, dark ? theme.bright : theme.dark);
    y = paragraph(ctx, event.label, left, y + 3, width, event.heading.size, 4, 800, dark ? theme.bright : ink, sans, flyerTypography.body) + 6;
    y = paragraph(ctx, event.text, left, y, width, event.note.size, 5, 550, ink, sans, flyerTypography.body, bottom - y) + 25;
  }
  if (deadline) {
    const start = Math.min(Math.max(y - 16, bottom), bottom + 12);
    rule(ctx, left, start, right, theme.bright);
    paragraph(ctx, deadline.label.replace(/^Fecha límite/i, "Límite"), left, start + 10, width, 54, 1, 650, ink);
    paragraph(ctx, deadline.value, left, start + 68, width, 60, 1, 800, theme.bright, serif);
  }
}

const count = new Intl.NumberFormat("es-PE");

function results(ctx: Canvas, slide: Extract<NewsSlide, { kind: "results" }>, theme: Theme, y: number) {
  const complete = slide.daily.reduce((sum, n) => sum + n, 0);
  const ratio = complete / slide.total;
  y = paragraph(ctx, `${count.format(complete)} de ${count.format(slide.total)}`, left, y, width, 86, 1, 800, theme.dark, serif) + 6;
  y = paragraph(ctx, "Beneficiarios que cobraron", left, y, width, 55, 1, 730, theme.dark) + 18;
  ctx.fillStyle = theme.bright;
  ctx.fillRect(left, y, width, 19);
  ctx.fillStyle = theme.dark;
  ctx.fillRect(left, y, width * ratio, 19);
  y += 40;
  const rank = paragraph(ctx, "Por región al día 3", left, y, width, 56, 1, 800, theme.dark) + 9;
  const highest = Math.max(...slide.regions.map(({ value }) => value));
  for (const [index, {name, value}] of slide.regions.entries()) {
    const row = rank + index * 59;
    paragraph(ctx, name, left, row, 286, 54, 1, 640, theme.dark);
    ctx.fillStyle = theme.bright;
    ctx.fillRect(left + 300, row + 31, (width - 475) * value / highest, 17);
    paragraph(ctx, count.format(value), right - 166, row, 166, 54, 1, 750, theme.dark);
  }
}

export function drawInfographic(
  ctx: Canvas,
  flyer: Flyer,
  image: HTMLImageElement,
  slide: NewsSlide,
  photo?: HTMLImageElement,
  institutionLogo?: HTMLImageElement,
) {
  const theme = flyer.theme;
  const dark = slide.kind === "schedule" || slide.kind === "steps" || (slide.kind === "cover" && flyer.type === "Guía");
  ctx.fillStyle = dark ? theme.dark : theme.light;
  ctx.fillRect(0, 0, flyerWidth, flyerHeight);
  masthead(ctx, flyer.slides.indexOf(slide), theme, dark, institutionLogo);
  if (slide.kind === "cover") {
    cover(ctx, flyer, slide, photo ?? image, Boolean(photo) && !flyer.photoIllustrative);
  } else if (slide.kind === "schedule") {
    milestones(ctx, slide.title, slide.events, theme, true, slide.deadline);
  } else if (slide.kind === "comparison") {
    milestones(ctx, slide.title, slide.items, theme, false);
  } else {
    const y = headline(ctx, slide.title, theme, dark) + 38;
    switch (slide.kind) {
      case "highlight": highlight(ctx, slide, theme, y); break;
      case "results": results(ctx, slide, theme, y); break;
      case "context": case "steps": case "eligibility": case "details": factList(ctx, slide.facts, theme, y, slide.kind); break;
    }
  }
  footer(ctx, flyer, dark);
}
