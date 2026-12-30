import type { Flyer } from "./flyer-content";
import type { Icon, NewsSlide } from "./infographics";

export const flyerWidth = 1080;
export const flyerHeight = 1920;
export const flyerSafeZone = { left: 104, right: 848, top: 276, bottom: 1390 };
export const flyerTypography = { body: 54, metadata: 42, mobileWidth: 360 };
export const minimumCoverImageHeight = 168;
const contentBottom = 1207;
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

function wrap(ctx: Canvas, text: string, measure: number, firstMeasure = measure) {
  const lines: string[] = [];
  let line = "";
  const words = text.trim().replace(/S\/\s+(?=\d)/g, "S/\u00a0").split(/[^\S\u00a0]+/);
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > (lines.length ? measure : firstMeasure)) {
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
  family: string, min: number, height: number, rows: number, firstMeasure = measure, leading = 1.12) {
  for (let px = size; px >= min; px--) {
    font(ctx, px, weight, family);
    const lines = wrap(ctx, value, measure, firstMeasure);
    const gap = Math.round(px * leading);
    const fullHeight = px + Math.max(0, lines.length - 1) * gap;
    if (lines.length <= rows && fullHeight <= height &&
      lines.every((line, index) => ctx.measureText(line).width <= (index ? measure : firstMeasure))) {
      return { lines, gap, size: px, height: lines.length ? fullHeight : 0 };
    }
  }
  return null;
}

function paintLines(ctx: Canvas, layout: NonNullable<ReturnType<typeof textLayout>>, x: number, y: number,
  weight: number, color: string, family: string, indent = 0) {
  font(ctx, layout.size, weight, family);
  ctx.fillStyle = color;
  layout.lines.forEach((line, index) => ctx.fillText(line, x + (index ? 0 : indent), y + layout.size + index * layout.gap));
}

function paragraph(ctx: Canvas, value: string, x: number, y: number, measure: number, size: number,
  rows: number, weight: number, color: string, family = sans, min = flyerTypography.body, height = Infinity) {
  const layout = textLayout(ctx, value, measure, size, weight, family, min, height, rows);
  if (!layout) throw new Error(`El texto necesita otra distribución: ${value}`);
  paintLines(ctx, layout, x, y, weight, color, family);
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

const icons: Record<Icon, string> = {
  news: "M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5",
  calendar: "M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18 M7 16h3 M14 16h3",
  check: "M9 4H5v17h14V4h-4 M9 3h6v4H9z M8 14l3 3 5-6",
  id: "M3 5h18v14H3z M11 10h6 M11 14h6 M8 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0 M4.5 15a2 2 0 0 1 4 0",
  bank: "M2 7h20v10H2z M7 7v3H2 M17 17v-3h5 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.1",
  phone: "M7 3l3 5-3 2c2 4 3 5 7 7l2-3 5 3-1 4c-9 1-18-8-17-17z",
  web: "M3 4h18v14H3z M8 22h8 M12 18v4 M3 8h18 M8 12h8",
};

function pictogram(ctx: Canvas, icon: Icon, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(icons[icon]));
  ctx.restore();
}

function factIcon(fact: Facts[number]): Icon {
  if (fact.icon !== "info" && fact.icon !== "news") return fact.icon;
  const label = fact.label.toLowerCase();
  if (/fecha|plazo|calendario|cronograma/.test(label)) return "calendar";
  if (/pago|cobr|monto|sueldo|depósito/.test(label)) return "bank";
  if (/documento|requisito|beneficiari|condiciones/.test(label)) return "id";
  if (/portal|canal|consulta/.test(label)) return "web";
  return fact.icon;
}

export function visibleFactLabel(label: string) {
  return /^(?:lo que informó la entidad|qué debes saber|recomendación|ten en cuenta|beneficiarios|paso \d+)$/i.test(label)
    ? "" : label;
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

function footer(ctx: Canvas, flyer: Flyer, dark: boolean, compact: boolean) {
  const ink = dark ? nearWhite : flyer.theme.dark;
  const divider = compact ? 1239 : 1222;
  const attribution = `${flyer.sourceShort ?? flyer.source} · ${flyer.date}`;
  const edge = 2;
  const boxX = left + edge;
  const linkSize = 52;
  const linkWeight = 760;
  font(ctx, linkSize, linkWeight);
  const boxWidth = Math.min(width - 2 * edge, Math.ceil(ctx.measureText(flyer.link).width) + 125);
  const standardLink = textLayout(ctx, flyer.link, boxWidth - 98, linkSize, linkWeight, sans, flyerTypography.metadata, Infinity, 1);
  const wideLink = standardLink ?? textLayout(ctx, flyer.link, boxWidth - 73, linkSize, linkWeight, sans, flyerTypography.metadata, Infinity, 1);
  const twoLines = !wideLink;
  const boxY = twoLines ? 1293 : 1305;
  const boxHeight = twoLines ? 93 : 79;
  rule(ctx, left, divider, right, ink);
  paragraph(ctx, attribution, left, divider + (twoLines ? 3 : 9), width, 42, 1, 640, ink, sans, flyerTypography.metadata);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 18);
  ctx.stroke();
  ctx.restore();
  if (wideLink) {
    paintLines(ctx, wideLink, boxX + (standardLink ? 25 : 15), boxY + 10, linkWeight, ink, sans);
  } else {
    const split = flyer.link.lastIndexOf("/") + 1;
    for (const [index, part] of [flyer.link.slice(0, split), flyer.link.slice(split)].entries())
      paragraph(ctx, part, boxX + 25, boxY + 1 + index * 42, boxWidth - 98, 42, 1, linkWeight, ink, sans, 42);
  }

  ctx.save();
  ctx.translate(boxX + boxWidth - (standardLink ? 63 : 50), boxY + (twoLines ? 26 : 19));
  ctx.scale(1.7, 1.7);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D("M5 19L19 5M7 5H19V17"));
  ctx.restore();
  return {
    left: boxX - edge,
    right: boxX + boxWidth + edge,
    top: boxY - edge,
    bottom: boxY + boxHeight + edge,
  };
}

function headline(ctx: Canvas, text: string, theme: Theme, dark: boolean, dense: boolean) {
  return paragraph(ctx, text, left, dense ? 370 : 379, width, dense ? 60 : 79, 7,
    735, dark ? nearWhite : theme.dark, serif, 60, 455);
}

function cover(ctx: Canvas, flyer: Flyer, slide: Extract<NewsSlide, { facts: unknown }>, image: HTMLImageElement) {
  const dark = flyer.type === "Guía";
  const ink = dark ? nearWhite : flyer.theme.dark;
  const text = slide.facts.map((fact, index) => index === 0 && slide.facts.length > 1
    ? `${fact.label}. ${fact.text}` : fact.text).join(" ");
  const isImageFirst = slide.coverMode === "image-first" || (dark && slide.coverMode !== "title-first");
  const start = 375;
  const titleGap = 18;
  const imageGap = 18;
  const available = contentBottom - start - titleGap - imageGap;
  const minimumTitle = textLayout(ctx, slide.title, width, 60, 745, serif, 60, 465, 7);
  if (!minimumTitle) throw new Error("La portada requiere un titular más breve.");
  const note = text ? textLayout(ctx, text, width, 58, 560, sans, flyerTypography.body,
    available - minimumTitle.height - minimumCoverImageHeight, 12, width, 1.07) : null;
  const title = textLayout(ctx, slide.title, width, 74, 745, serif, 60,
    Math.min(465, available - (note?.height ?? 0) - minimumCoverImageHeight), 7) ?? minimumTitle;
  const photoHeight = Math.min(418, available - title.height - (note?.height ?? 0));
  const showPhoto = photoHeight >= minimumCoverImageHeight && (!text || note);
  let y = start;
  const placeImage = () => {
    shot(ctx, image, left, y, width, photoHeight);
    y += photoHeight;
    y += imageGap;
  };
  if (!showPhoto) {
    const compact = textLayout(ctx, slide.title, width, 64, 745, serif, 60,
      476, 8, width - 76, 1.05);
    if (!compact) throw new Error("La portada necesita una variante con un titular más breve.");
    disc(ctx, left + 28, y + 28, 27, flyer.theme.bright);
    const topicIcon = flyer.slides.find((item) => item.kind === "highlight")?.icon;
    pictogram(ctx, topicIcon ?? (slide.facts[0] ? factIcon(slide.facts[0]) : "news"),
      left + 10, y + 10, 36, flyer.theme.dark);
    paintLines(ctx, compact, left, y, 745, ink, serif, 76);
    y += compact.height + titleGap;
  } else {
    if (isImageFirst) placeImage();
    y = paragraph(ctx, slide.title, left, y, width, title.size, 7, 745, ink, serif, 60) + titleGap;
    if (!isImageFirst) placeImage();
  }
  if (text) {
    const summary = showPhoto ? note : textLayout(ctx, text, width, 54, 560, sans, 54,
      contentBottom - y, 13, width, 1.05);
    if (!summary) throw new Error("El resumen no cabe completo en la portada.");
    paintLines(ctx, summary, left, y, 560, ink, sans);
  }
  return showPhoto ? photoHeight : 0;
}

function factList(ctx: Canvas, facts: Facts, theme: Theme, y: number, kind: "context" | "steps" | "eligibility" | "details",
  illustration?: HTMLImageElement) {
  const numbered = kind === "steps";
  const ink = numbered ? nearWhite : theme.dark;
  const rail = left + 27;
  const formats = [
    { inset: 78, size: 58, gap: 33, separate: true },
    { inset: 68, size: 54, gap: 25, separate: true },
    { inset: 68, size: 54, gap: 21, separate: false },
    { inset: 68, size: 54, gap: 17, separate: false, wrap: true },
    { inset: 68, size: 54, gap: 12, separate: false, wrap: true, compact: true },
  ];
  const layouts = formats.map((format) => {
    const measure = format.wrap ? width : width - format.inset;
    const rows = facts.map((fact) => {
      const label = visibleFactLabel(fact.label);
      const heading = label && format.separate ? label : "";
      const body = !format.separate && label ? `${label}. ${fact.text}` : fact.text;
      const headingFit = textLayout(ctx, heading, measure, 56, 820, sans, 54, Infinity, 3);
      const bodyFit = textLayout(ctx, body, measure, format.size, 560, sans, 54,
        Infinity, 16, width - format.inset, format.compact ? 1.01 : format.wrap ? 1.05 : 1.12);
      return headingFit && bodyFit ? {
        fact, heading, body, headingFit, bodyFit,
        height: Math.max(56, headingFit.height + (heading ? 12 : 0) + bodyFit.height),
      } : null;
    });
    if (rows.some((row) => !row)) return null;
    const fitted = rows.flatMap((row) => row ? [row] : []);
    const height = fitted.reduce((sum, row) => sum + row.height, 0) + format.gap * Math.max(0, rows.length - 1);
    return { ...format, rows: fitted, height, measure };
  });
  const minimumIllustrationBand = 148;
  const illustrated = illustration && layouts.find((format) => format && !format.compact &&
    y + format.height + format.gap + minimumIllustrationBand <= contentBottom);
  const plan = illustrated || layouts.find((format) => format && y + format.height <= (format.compact ? 1230 : contentBottom));
  if (!plan || !facts.length) throw new Error("Los datos necesitan una variante más breve; deben verse todos completos.");

  const x = left + plan.inset;
  for (const [index, row] of plan.rows.entries()) {
    if (numbered && !plan.wrap && index < plan.rows.length - 1) {
      ctx.fillStyle = theme.bright;
      ctx.fillRect(rail - 1, y + 31, 2, row.height + plan.gap);
    } else if (index && !numbered) {
      rule(ctx, x, y - Math.floor(plan.gap / 2), right, theme.dark);
    }
    disc(ctx, rail, y + 29, 26, theme.bright);
    if (numbered) {
      paragraph(ctx, String(index + 1), left + 15, y + 2, 38, 42, 1, 820, theme.dark, sans, flyerTypography.metadata);
    } else {
      const icon = kind === "eligibility" && index === 0 ? "id" : factIcon(row.fact);
      pictogram(ctx, icon, rail - 17, y + 12, 34, theme.dark);
    }
    const bodyTop = row.heading
      ? paragraph(ctx, row.heading, x, y, plan.measure, row.headingFit.size, 3, 820, ink) + 12 : y;
    paintLines(ctx, row.bodyFit, plan.wrap ? left : x, bodyTop, 560, ink, sans, plan.wrap ? plan.inset : 0);
    y += row.height + plan.gap;
  }
  if (illustration && illustrated) {
    const height = Math.min(290, contentBottom - y);
    shot(ctx, illustration, left, y, width, height);
  }
  return Boolean(plan.compact);
}

function highlight(ctx: Canvas, slide: Extract<NewsSlide, { kind: "highlight" }>, theme: Theme, y: number) {
  const cadence = /^(.*?)\s+(al mes|por mes|mensuales?)$/iu.exec(slide.value);
  const reserved = cadence ? 239 : 176;
  const note = textLayout(ctx, slide.context, width, 58, 580, sans, flyerTypography.body,
    Math.min(550, contentBottom - y - reserved), 9);
  if (!note) throw new Error("La cifra necesita una explicación completa y más breve.");
  const value = cadence?.[1] ?? slide.value;
  const budget = Math.min(255, contentBottom - y - note.height - (cadence ? 179 : 116));
  const emphasis = textLayout(ctx, value, width, 137, 775, serif, 60, budget, 3, width - 96);
  if (!emphasis) throw new Error("La cifra debe presentarse en una forma más breve.");
  const bandHeight = emphasis.height + (cadence ? 131 : 70);
  ctx.fillStyle = theme.bright;
  ctx.fillRect(0, y, flyerWidth, bandHeight);
  pictogram(ctx, slide.icon, left + 6, y + 42, 61, theme.dark);
  paintLines(ctx, emphasis, left, y + 28, 775, theme.dark, serif, 96);
  const bottom = y + 28 + emphasis.height;
  if (cadence) paragraph(ctx, cadence[2], left + 96, bottom + 13, width - 96, 57, 1, 740, theme.dark);
  paragraph(ctx, slide.context, left, y + bandHeight + 33, width, note.size, 9, 580, theme.dark);
}

function milestones(
  ctx: Canvas,
  slide: Extract<NewsSlide, { kind: "comparison" | "schedule" }>,
  theme: Theme,
) {
  const dark = slide.kind === "schedule";
  const events = dark ? slide.events : slide.items;
  const deadline = dark ? slide.deadline : undefined;
  const caption = dark ? slide.caption : "";
  const linked = dark || slide.sequence === true;
  const values = !dark && slide.bars && events.every(({ value }) => /^\d+$/.test(value))
    ? events.map(({ value }) => Number(value)) : [];
  const maximum = Math.max(0, ...values);
  const ink = dark ? nearWhite : theme.dark;
  const bottom = deadline ? contentBottom - 137 : contentBottom;
  const x = left + 60;
  const measure = right - x;
  const captionFit = textLayout(ctx, caption, width, 54, 560, sans, 54, Infinity, 4);
  if (!captionFit) throw new Error("El contexto del calendario necesita otra distribución.");
  const rows = events.map((event) => {
    const label = `${event.label} · ${event.value}`;
    const heading = textLayout(ctx, label, measure, 56, 800, sans, 54, Infinity, 4);
    const note = textLayout(ctx, event.text, linked ? measure : width, 54, 550, sans,
      54, Infinity, 8, linked ? measure : width, 1.05);
    if (!heading || !note) throw new Error(`El texto necesita otra distribución: ${label}`);
    const height = heading.height + note.height + (maximum ? 38 : 12);
    return { label, heading, note, event, height };
  });
  const gap = 24;
  const rowHeight = rows.reduce((height, row) => height + row.height, 0) + gap;
  const captionSpace = caption ? captionFit.height + 20 : 0;
  let y = paragraph(ctx, slide.title, left, 379, width, 70, 4, 735, ink, serif, 60,
    bottom - 379 - 24 - rowHeight - captionSpace) + 24;
  if (caption) y = paragraph(ctx, caption, left, y, width, 54, 4, 560, ink) + 20;
  for (const [index, event] of rows.entries()) {
    if (!index && linked) {
      ctx.fillStyle = dark ? theme.bright : theme.dark;
      ctx.fillRect(left + 21, y + 25, 2, event.height + gap);
    }
    const icon = event.event.icon ?? (linked ? "calendar" : maximum ? "id" : /S\//.test(event.event.value) ? "bank" : "info");
    disc(ctx, left + 22, y + 25, 22, theme.bright);
    pictogram(ctx, icon, left + 8, y + 11, 28, theme.dark);
    let bodyTop = paragraph(ctx, event.label, x, y, measure, event.heading.size, 4, 800, dark ? theme.bright : ink) + 8;
    if (maximum) {
      ctx.fillStyle = theme.dark;
      ctx.fillRect(x, bodyTop + 2, measure * values[index] / maximum, 13);
      bodyTop += 24;
    }
    paintLines(ctx, event.note, linked ? x : left, bodyTop, 550, ink, sans);
    y += event.height + gap;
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

function calendarTable(ctx: Canvas, slide: Extract<NewsSlide, { kind: "calendar-table" }>, theme: Theme) {
  const titleEnd = paragraph(ctx, slide.title, left, 370, width, 60, 1, 735, theme.dark, serif, 60);
  const header = paragraph(ctx, "Inicial del apellido paterno", left, titleEnd + 7, width, 54, 1, 560, theme.dark) + 8;
  const monthWidth = 158;
  const cellWidth = (width - monthWidth) / slide.groups.length;
  const rowHeight = 55;
  const cell = (label: string, column: number, y: number, weight: number) => {
    const x = left + monthWidth + column * cellWidth;
    font(ctx, 54, weight);
    const padding = (cellWidth - ctx.measureText(label).width) / 2;
    paragraph(ctx, label, x + padding, y, cellWidth - padding, 54, 1, weight, theme.dark);
  };
  ctx.fillStyle = theme.bright;
  ctx.fillRect(left, header, width, rowHeight);
  paragraph(ctx, "Mes", left + 12, header, monthWidth - 12, 54, 1, 750, theme.dark);
  slide.groups.forEach((group, index) => cell(group, index, header, 750));
  for (const [index, { month, days }] of slide.rows.entries()) {
    const y = header + (index + 1) * rowHeight;
    if (index % 2 === 0) {
      ctx.fillStyle = "#ffffff84";
      ctx.fillRect(left, y, width, rowHeight);
    }
    paragraph(ctx, month, left + 12, y, monthWidth - 12, 54, 1, 660, theme.dark);
    days.forEach((day, column) => cell(String(day), column, y, 670));
  }
  rule(ctx, left + monthWidth, header + rowHeight, right, theme.dark);
}

function visitWindows(ctx: Canvas, slide: Extract<NewsSlide, { kind: "visit-windows" }>, theme: Theme) {
  const titleEnd = paragraph(ctx, slide.title, left, 370, width, 60, 1, 735, theme.dark, serif, 60);
  const axis = paragraph(ctx, "Periodo de visitas", left, titleEnd + 7, width, 54, 1, 560, theme.dark) + 6;
  const plotLeft = left + 356;
  const scale = (right - plotLeft) / 31;
  const rowHeight = 54;
  for (const day of [1, 15, 31]) {
    const x = day === 31 ? right - 65 : plotLeft + (day - 1) * scale;
    paragraph(ctx, String(day), x, axis, right - x, 54, 1, 690, theme.dark);
  }
  slide.rows.forEach(({ month, start, end }, index) => {
    const y = axis + 58 + index * rowHeight;
    paragraph(ctx, month, left, y, 138, 54, 1, 660, theme.dark);
    paragraph(ctx, `${start}–${end}`, left + 142, y, 200, 54, 1, 810, theme.dark);
    ctx.fillStyle = theme.bright;
    ctx.fillRect(plotLeft, y + 29, right - plotLeft, 12);
    ctx.fillStyle = theme.dark;
    ctx.fillRect(plotLeft + (start - 1) * scale, y + 26, (end - start + 1) * scale, 18);
  });
}

export function drawInfographic(
  ctx: Canvas,
  flyer: Flyer,
  image: HTMLImageElement,
  slide: NewsSlide,
  photo?: HTMLImageElement,
  institutionLogo?: HTMLImageElement,
  stepArtwork?: HTMLImageElement,
) {
  const theme = flyer.theme;
  const dark = slide.kind === "schedule" || slide.kind === "steps" || (slide.kind === "cover" && flyer.type === "Guía");
  ctx.fillStyle = dark ? theme.dark : theme.light;
  ctx.fillRect(0, 0, flyerWidth, flyerHeight);
  masthead(ctx, flyer.slides.indexOf(slide), theme, dark, institutionLogo);
  let compactFooter = false;
  let coverImageHeight = 0;
  if (slide.kind === "cover") {
    coverImageHeight = cover(ctx, flyer, slide, photo ?? image);
  } else if (slide.kind === "schedule" || slide.kind === "comparison") {
    milestones(ctx, slide, theme);
  } else if (slide.kind === "calendar-table") {
    calendarTable(ctx, slide, theme);
    compactFooter = true;
  } else if (slide.kind === "visit-windows") {
    visitWindows(ctx, slide, theme);
    compactFooter = true;
  } else {
    const dense = "facts" in slide || (slide.kind === "highlight" && slide.context.length > 115);
    const y = headline(ctx, slide.title, theme, dark, dense) + (dense ? 20 : 38);
    switch (slide.kind) {
      case "highlight": highlight(ctx, slide, theme, y); break;
      case "results": results(ctx, slide, theme, y); break;
      case "context": case "steps": case "eligibility": case "details":
        compactFooter = factList(ctx, slide.facts, theme, y, slide.kind, slide.kind === "steps" ? stepArtwork : undefined);
        break;
    }
  }
  const linkBounds = footer(ctx, flyer, dark, compactFooter);
  return { coverImageHeight, linkBounds };
}
