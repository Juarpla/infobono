import { appendFile } from "node:fs/promises";
import { editorialRequest } from "./editorial-api.mjs";
import { prepareFlyer, publishFlyer } from "./flyer-generation.mjs";

const scope = process.argv[2];
const kinds = { todas: ["g", "n"], guias: ["g"], noticias: ["n"] }[scope];
const publish = process.argv.includes("--publish");
const pending = process.argv.includes("--pending");
const directory = process.env.INFOBONO_FLYER_OUTPUT;
if (!kinds || !directory) throw new Error("Indica un catálogo y el directorio de PNG.");
const targets = new Set((process.env.INFOBONO_FLYER_TARGETS ?? "").split(",").map((path) => path.trim()).filter(Boolean));
if ([...targets].some((path) => !/^\/[gn]\/[a-z0-9]{1,12}$/.test(path) || !kinds.includes(path[1])))
  throw new Error("Cada ruta corta debe corresponder al catálogo seleccionado.");

const summary = ["## Regeneración de infografías", publish ? "Publicación en D1." : "Simulación."];
let succeeded = 0;
let failed = 0;
try {
  const catalog = (await Promise.all(kinds.map((tipo) =>
    editorialRequest("infografias", { params: { tipo, pendientes: String(pending) } }),
  ))).flat();
  const briefs = targets.size ? catalog.filter(({ flyer }) => targets.has(flyer.sharePath)) : catalog;
  if (targets.size && briefs.length !== targets.size)
    throw new Error("Alguna ruta solicitada no está en el catálogo vigente de esta ejecución.");
  const counts = Object.fromEntries(kinds.map((kind) => [kind, briefs.filter(({ flyer }) => flyer.sharePath.startsWith(`/${kind}/`)).length]));
  summary.push(`Catálogo seleccionado: ${counts.g ?? 0} guías y ${counts.n ?? 0} noticias de los últimos 15 días.`);
  for (let offset = 0; offset < briefs.length; offset += 5) {
    const rows = await Promise.all(briefs.slice(offset, offset + 5).map(async (brief) => {
      const link = `[Ver ${brief.flyer.type.toLowerCase()}](https://${brief.flyer.link}/media)`;
      try {
        const result = await prepareFlyer(brief, directory);
        if (publish) await publishFlyer(result);
        succeeded++;
        return `- ${link} · cuatro PNG aprobados · intento ${result.attempt}`;
      } catch (error) {
        failed++;
        return `- ${link} · ${String(error.message).split("\n")[0]}`;
      }
    }));
    console.log(rows.join("\n"));
    summary.push(...rows);
  }
} finally {
  summary.push(`${succeeded} publicaciones aprobadas, ${succeeded * 4} PNG y ${failed} pendientes.`);
  const output = summary.join("\n") + "\n";
  console.log(summary.at(-1));
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, output);
}
if (failed) process.exitCode = 1;
