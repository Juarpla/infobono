import type { Flyer } from "./media";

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
) {
  for (let fontSize = size; fontSize >= minimum; fontSize--) {
    setFont(ctx, fontSize, weight);
    const wrapped = wrap(ctx, text, measure);
    if (wrapped.length <= rows) return { lines: wrapped, fontSize };
  }
  const lines = wrap(ctx, text, measure).slice(0, rows);
  let tail = lines.pop() ?? "";
  while (tail && ctx.measureText(tail + "…").width > measure)
    tail = tail.slice(0, -1);
  return { lines: [...lines, tail.trimEnd() + "…"], fontSize: minimum };
}

function linesAt(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  y: number,
  gap: number,
) {
  lines.forEach((line, index) => ctx.fillText(line, left, y + gap * index, measure));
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

function brand(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(left, 132);
  ctx.scale(1.6, 1.6);
  ctx.lineCap = "round";
  ctx.lineWidth = 3.2;
  ctx.fillStyle = ctx.strokeStyle = gold;
  ctx.stroke(new Path2D("M19 2v3M7 7l2.3 2.3M31 7l-2.3 2.3M2 18h3M33 18h3"));
  ctx.fill(new Path2D("M9 21a10 10 0 0 1 20 0Z"));
  ctx.strokeStyle = green;
  ctx.stroke(new Path2D("M2 24h34M8 30h22"));
  ctx.restore();
  ctx.fillStyle = green;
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
