import type { Flyer } from "./media";
import type { Icon, NewsSlide } from "./infographics";

export const flyerWidth = 1080;
export const flyerHeight = 1920;
const left = 88;
const measure = 804;
const ink = "#123a33";
const green = "#064b3d";
const mint = "#c9e8da";
const paper = "#fff4df";
const gold = "#ffc552";
const font = '"DM Sans Variable", "DM Sans", sans-serif';

function setFont(ctx: CanvasRenderingContext2D, size: number, weight: number) {
  ctx.font = `${weight} ${size}px ${font}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fit(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  minimum: number,
  weight: number,
  rows: number,
  width = measure,
) {
  for (let fontSize = size; fontSize >= minimum; fontSize--) {
    setFont(ctx, fontSize, weight);
    const wrapped = wrap(ctx, text, width);
    if (wrapped.length <= rows) return { lines: wrapped, fontSize };
  }
  const lines = wrap(ctx, text, width).slice(0, rows);
  let tail = lines.pop() ?? "";
  while (tail && ctx.measureText(tail + "…").width > width)
    tail = tail.slice(0, -1);
  return { lines: [...lines, tail.trimEnd() + "…"], fontSize: minimum };
}

function linesAt(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  y: number,
  gap: number,
  x = left,
  width = measure,
) {
  lines.forEach((line, index) => ctx.fillText(line, x, y + gap * index, width));
  return y + gap * (lines.length - 1);
}

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function illustration(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  y: number,
  height: number,
) {
  const scale = Math.max(measure / image.naturalWidth, height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  ctx.save();
  panel(ctx, left, y, measure, height, 34);
  ctx.clip();
  ctx.drawImage(
    image,
    left + (measure - width) / 2,
    y + (height - drawnHeight) / 2,
    width,
    drawnHeight,
  );
  ctx.restore();
}

function brand(ctx: CanvasRenderingContext2D, color = green) {
  ctx.save();
  ctx.translate(left, 132);
  ctx.scale(1.6, 1.6);
  ctx.lineCap = "round";
  ctx.lineWidth = 3.2;
  ctx.fillStyle = ctx.strokeStyle = gold;
  ctx.stroke(new Path2D("M19 2v3M7 7l2.3 2.3M31 7l-2.3 2.3M2 18h3M33 18h3"));
  ctx.fill(new Path2D("M9 21a10 10 0 0 1 20 0Z"));
  ctx.strokeStyle = color;
  ctx.stroke(new Path2D("M2 24h34M8 30h22"));
  ctx.restore();
  ctx.fillStyle = color;
  setFont(ctx, 54, 800);
  ctx.fillText("Infobono", 168, 181);
}

function invitation(
  ctx: CanvasRenderingContext2D,
  label: string,
  link: string,
  y: number,
) {
  ctx.fillStyle = green;
  panel(ctx, left, y, measure, 158, 29);
  ctx.fill();
  ctx.fillStyle = mint;
  setFont(ctx, 30, 700);
  ctx.fillText(label, left + 36, y + 54, measure - 72);
  ctx.fillStyle = "#fff9eb";
  setFont(ctx, 49, 800);
  ctx.fillText(link, left + 36, y + 114, measure - 112);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.save();
  ctx.translate(left + measure - 73, y + 66);
  ctx.stroke(new Path2D("M0 27 29 0M11 0h18v18"));
  ctx.restore();
}

export function drawFlyer(
  ctx: CanvasRenderingContext2D,
  flyer: Flyer,
  image: HTMLImageElement,
) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, flyerWidth, flyerHeight);
  ctx.fillStyle = "#f9e7bb";
  ctx.beginPath();
  ctx.arc(1005, 65, 236, 0, Math.PI * 2);
  ctx.fill();
  brand(ctx);

  ctx.fillStyle = green;
  setFont(ctx, 31, 800);
  const dateLabel = flyer.type === "Guía" ? "Guía · Revisada el" : "Noticia ·";
  ctx.fillText(`${dateLabel} ${flyer.date}`, left, 269);

  ctx.fillStyle = ink;
  const title = fit(ctx, flyer.title, 90, 58, 800, 4);
  const titleBottom = linesAt(ctx, title.lines, 365, title.fontSize * 1.04);
  const artTop = Math.max(482, titleBottom + 40);

  const summary = fit(ctx, flyer.summary, 43, 39, 650, 5);
  const detail = fit(ctx, flyer.detail, 36, 32, 500, 4);
  const copyHeight = 121 + (summary.lines.length - 1) * 52 + (detail.lines.length - 1) * 44;
  const artHeight = Math.min(585, Math.max(316, 1418 - artTop - copyHeight));
  illustration(ctx, image, artTop, artHeight);
  setFont(ctx, summary.fontSize, 650);
  const summaryBottom = linesAt(ctx, summary.lines, artTop + artHeight + 64, 52);
  ctx.fillStyle = "#34544a";
  setFont(ctx, detail.fontSize, 500);
  const detailBottom = linesAt(ctx, detail.lines, summaryBottom + 57, 44);

  ctx.fillStyle = green;
  setFont(ctx, 29, 720);
  const sourceY = Math.min(1518, detailBottom + 52);
  ctx.fillText("Fuente · " + flyer.source, left, sourceY, measure);
  invitation(
    ctx,
    flyer.type === "Guía" ? "Lee la guía completa" : "Lee la noticia completa",
    flyer.link,
    Math.max(1455, sourceY + 42),
  );
}

const symbols: Record<Icon, string> = {
  news: "M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5",
  calendar: "M4 6h16v14H4zM8 3v6m8-6v6M4 11h16m-11 4h2m2 0h2",
  check: "M8 4h8v4H8zM8 6H5v15h14V6h-3m-7 9 2 2 4-4",
  id: "M3 5h18v14H3zM9 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6 16q3-3 6 0m2-6h4m-4 4h4",
  bank: "M3 9 12 4l9 5H3Zm2 9v-5m5 5v-5m4 5v-5m5 5v-5M3 21h18",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8v.2",
  phone: "M8 3H5a2 2 0 0 0-2 2 16 16 0 0 0 16 16 2 2 0 0 0 2-2v-3l-5-2-2 2a12 12 0 0 1-6-6l2-2-2-5Z",
  web: "M3 5h18v13H3zM3 8h18m-12 13h6m-3-3v3",
};

function glyph(ctx: CanvasRenderingContext2D, icon: Icon, x: number, y: number, scale: number, color: string) {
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

function textBlock(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, weight: number, rows: number) {
  const { lines, fontSize } = fit(ctx, text, size, Math.floor(size * .75), weight, rows, width);
  setFont(ctx, fontSize, weight);
  return linesAt(ctx, lines, y, fontSize * 1.18, x, width);
}

function factBlock(
  ctx: CanvasRenderingContext2D,
  fact: { icon: Icon; label: string; text: string },
  y: number,
  height: number,
  highlight: boolean,
) {
  ctx.fillStyle = highlight ? "#f9dda3" : "#e4f1e7";
  panel(ctx, left, y, measure, height, 28);
  ctx.fill();
  ctx.fillStyle = green;
  panel(ctx, left + 27, y + 27, 76, 76, 19);
  ctx.fill();
  glyph(ctx, fact.icon, left + 42, y + 42, 1.9, paper);

  const x = left + 126;
  const width = measure - 156;
  ctx.fillStyle = ink;
  const label = fit(ctx, fact.label, 42, 32, 800, 2, width);
  const text = fit(ctx, fact.text, 37, 34, 540, 4, width);
  const copyHeight = (label.lines.length - 1) * 40 + 43 + (text.lines.length - 1) * 39;
  const labelBase = y + Math.max(52, (height - copyHeight) / 2 + 12);
  setFont(ctx, label.fontSize, 800);
  label.lines.forEach((line, index) => ctx.fillText(line, x, labelBase + 40 * index, width));
  const textBase = labelBase + (label.lines.length - 1) * 40 + 43;
  setFont(ctx, text.fontSize, 540);
  text.lines.forEach((line, index) => ctx.fillText(line, x, textBase + index * 39, width));
}

function drawSchedule(ctx: CanvasRenderingContext2D, slide: Extract<NewsSlide, { kind: "schedule" }>, y: number) {
  ctx.fillStyle = mint;
  const captionBottom = textBlock(ctx, slide.caption, left, y + 55, measure, 38, 650, 2);
  const first = captionBottom + 62;
  const spacing = 266;
  ctx.strokeStyle = "#a9d7c5";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(left + 12, first + 92);
  ctx.lineTo(left + 12, first + spacing * (slide.deadline ? 2 : 1) + 92);
  ctx.stroke();
  slide.events.forEach(({ label, value, text }, index) => {
    const top = first + index * spacing;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(left + 12, top + 92, 12, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "#e7f0df";
    panel(ctx, left + 58, top, measure - 58, 236, 26);
    ctx.fill();
    ctx.fillStyle = ink;
    setFont(ctx, 35, 730);
    ctx.fillText(label, left + 94, top + 53, measure - 130);
    textBlock(ctx, value, left + 94, top + 126, measure - 130, 68, 820, 1);
    textBlock(ctx, text, left + 94, top + 172, measure - 130, 33, 630, 2);
  });
  if (!slide.deadline) return;
  const end = first + 2 * spacing;
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(left + 12, end + 87, 12, 0, 2 * Math.PI);
  ctx.fill();
  panel(ctx, left + 58, end, measure - 58, 198, 26);
  ctx.fill();
  ctx.fillStyle = ink;
  setFont(ctx, 34, 720);
  ctx.fillText(slide.deadline.label, left + 94, end + 67, measure - 138);
  textBlock(ctx, slide.deadline.value, left + 94, end + 141, measure - 138, 52, 820, 1);
}

function drawHighlight(
  ctx: CanvasRenderingContext2D,
  slide: Extract<NewsSlide, { kind: "highlight" }>,
  image: HTMLImageElement,
  y: number,
) {
  const top = y + 56;
  ctx.fillStyle = "#f8dda6";
  panel(ctx, left, top, measure, 527, 29);
  ctx.fill();
  glyph(ctx, slide.icon, left + 36, top + 31, 3.2, green);
  ctx.fillStyle = ink;
  const valueBottom = textBlock(ctx, slide.value, left + 36, top + 191, measure - 72, 105, 820, 2);
  textBlock(ctx, slide.context, left + 36, valueBottom + 54, measure - 72, 39, 600, 4);
  illustration(ctx, image, top + 555, Math.min(350, 1480 - (top + 555)));
}

function drawComparison(ctx: CanvasRenderingContext2D, slide: Extract<NewsSlide, { kind: "comparison" }>, y: number) {
  const top = y + 95;
  const gap = 42;
  const width = (measure - gap) / 2;
  slide.items.forEach((item, index) => {
    const x = left + index * (width + gap);
    ctx.fillStyle = index === 0 ? "#e1eee5" : "#f8dda6";
    panel(ctx, x, top, width, 632, 25);
    ctx.fill();
    glyph(ctx, item.icon ?? (slide.sequence ? "calendar" : "bank"), x + 27, top + 37, 3, green);
    ctx.fillStyle = ink;
    textBlock(ctx, item.label, x + 27, top + 159, width - 54, 38, 730, 2);
    const valueBottom = textBlock(ctx, item.value, x + 27, top + 274, width - 54, 69, 820, 2);
    textBlock(ctx, item.text, x + 27, valueBottom + 69, width - 54, 34, 550, 5);
  });
  if (slide.sequence) {
    const x = left + width + 6;
    ctx.strokeStyle = green;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, top + 275);
    ctx.lineTo(x + 29, top + 275);
    ctx.lineTo(x + 17, top + 263);
    ctx.moveTo(x + 29, top + 275);
    ctx.lineTo(x + 17, top + 287);
    ctx.stroke();
  }
}

function drawBrief(ctx: CanvasRenderingContext2D, facts: { icon: Icon; label: string; text: string }[], y: number) {
  let row = y + 87;
  facts.forEach((fact, index) => {
    ctx.strokeStyle = "#91b5a8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, row - 42);
    ctx.lineTo(left + measure, row - 42);
    ctx.stroke();
    glyph(ctx, fact.icon, left + 3, row, 3.4, green);
    const x = left + 119;
    const width = measure - 119;
    ctx.fillStyle = green;
    const heading = textBlock(ctx, fact.label, x, row + 30, width, 43, 820, 2);
    ctx.fillStyle = ink;
    const body = textBlock(ctx, fact.text, x, heading + 66, width, index === 0 ? 49 : 44, 560, 5);
    row = body + 115;
  });
}

const formatCount = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

function drawResults(ctx: CanvasRenderingContext2D, slide: Extract<NewsSlide, { kind: "results" }>, y: number) {
  const completed = slide.daily.reduce((sum, value) => sum + value, 0);
  const rate = completed / slide.total;
  const center = left + 120;
  const ringY = y + 207;
  ctx.lineWidth = 25;
  for (const [stroke, end] of [["#d5e6da", 1], [green, rate]] as const) {
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(center, ringY, 100, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * end);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = green;
  setFont(ctx, 47, 820);
  ctx.fillText(`${(rate * 100).toFixed(2).replace(".", ",")} %`, center, ringY + 16);
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  setFont(ctx, 43, 800);
  ctx.fillText(`${formatCount(completed)} personas cobraron`, left, y + 376, measure);
  setFont(ctx, 33, 550);
  ctx.fillText(`de ${formatCount(slide.total)} beneficiarios registrados`, left, y + 424, measure);

  const max = Math.max(...slide.daily);
  slide.daily.forEach((value, index) => {
    const x = left + 300 + 170 * index;
    const height = 166 * value / max;
    const bottom = y + 296;
    ctx.fillStyle = index === 0 ? "#0e604d" : "#427f6c";
    panel(ctx, x, bottom - height, 126, height, 10);
    ctx.fill();
    ctx.fillStyle = ink;
    setFont(ctx, 29, 790);
    ctx.fillText(formatCount(value), x, bottom - height - 13, 126);
    setFont(ctx, 27, 610);
    ctx.fillText("Día " + (index + 1), x, bottom + 37);
  });

  const rankY = y + 505;
  ctx.fillStyle = ink;
  setFont(ctx, 44, 800);
  ctx.fillText("Cobros por región al tercer día", left, rankY, measure);
  const highest = Math.max(...slide.regions.map(({ value }) => value));
  slide.regions.forEach(({ name, value }, index) => {
    const row = rankY + 56 + 86 * index;
    ctx.fillStyle = ink;
    setFont(ctx, 33, 720);
    ctx.fillText(name, left, row);
    ctx.textAlign = "right";
    ctx.fillText(formatCount(value), left + measure, row);
    ctx.textAlign = "left";
    ctx.fillStyle = index === 0 ? "#0e604d" : "#427f6c";
    panel(ctx, left, row + 14, measure * value / highest, 13, 6);
    ctx.fill();
  });
}

export function drawNewsSlide(
  ctx: CanvasRenderingContext2D,
  flyer: Flyer,
  image: HTMLImageElement,
  slide: NewsSlide,
) {
  const dark = slide.kind === "schedule";
  ctx.fillStyle = dark ? "#0c493f" : slide.kind === "details" ? "#dcece8" : paper;
  ctx.fillRect(0, 0, flyerWidth, flyerHeight);
  brand(ctx, dark ? paper : green);
  ctx.fillStyle = dark ? mint : green;
  setFont(ctx, 30, 680);
  ctx.fillText(`Fuente · ${flyer.source} · ${flyer.date}`, left, 249, measure);

  ctx.fillStyle = dark ? paper : ink;
  const title = fit(ctx, slide.title, 77, 59, 800, 4);
  const titleBottom = linesAt(ctx, title.lines, 358, title.fontSize * 1.08);

  if (slide.kind === "schedule") {
    drawSchedule(ctx, slide, titleBottom);
  } else if (slide.kind === "results") {
    drawResults(ctx, slide, titleBottom);
  } else if (slide.kind === "highlight") {
    drawHighlight(ctx, slide, image, titleBottom);
  } else if (slide.kind === "comparison") {
    drawComparison(ctx, slide, titleBottom);
  } else if (slide.kind === "context") {
    drawBrief(ctx, slide.facts, titleBottom);
  } else if (slide.kind === "eligibility") {
    const top = titleBottom + 70;
    ctx.fillStyle = "#e4f1e7";
    panel(ctx, left, top, measure, 650, 29);
    ctx.fill();
    let y = top + 115;
    for (const fact of slide.facts) {
      glyph(ctx, "check", left + 34, y - 50, 2.6, green);
      ctx.fillStyle = ink;
      const bottom = textBlock(ctx, fact.label, left + 123, y, measure - 158, 42, 800, 2);
      y = textBlock(ctx, fact.text, left + 123, bottom + 58, measure - 158, 40, 550, 4) + 96;
    }
  } else {
    const hasArt = slide.kind === "cover";
    const artTop = Math.max(452, titleBottom + 52);
    const artHeight = 490;
    if (hasArt) illustration(ctx, image, artTop, artHeight);
    const y = hasArt ? artTop + artHeight + 38 : titleBottom + 96;
    const available = 1504 - y;
    const block = Math.min(270, Math.floor((available - 24 * (slide.facts.length - 1)) / slide.facts.length));
    if (slide.kind === "steps" && slide.facts.length === 3) {
      ctx.strokeStyle = "#9db9a6";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(left + 65, y + 65);
      ctx.lineTo(left + 65, y + 65 + 2 * (block + 24));
      ctx.stroke();
    }
    slide.facts.forEach((fact, index) =>
      factBlock(ctx, fact, y + (block + 24) * index, block, index === 0),
    );
    const bottom = y + (block + 24) * slide.facts.length;
    if (slide.kind === "details" && bottom < 1290) {
      illustration(ctx, image, bottom + 4, Math.min(382, 1496 - bottom));
    }
  }
  if (dark) {
    ctx.fillStyle = "#277164";
    panel(ctx, left - 5, 1548, measure + 10, 168, 31);
    ctx.fill();
  }
  invitation(ctx, "Lee la noticia completa", flyer.link, 1553);
}
