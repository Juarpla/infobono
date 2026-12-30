import { appendFile } from "node:fs/promises";
import { editorialRequest } from "./editorial-api.mjs";
import { retryTransient } from "./retry.mjs";

const slot = process.env.FLYER_SLOT;
const run = process.env.GITHUB_RUN_ID + "-" + process.env.GITHUB_RUN_ATTEMPT;
const paths = await retryTransient(() => editorialRequest("infografias", { body: { action: "claim", slot, run } }));
if (!Array.isArray(paths) || paths.some(path => typeof path !== "string" || !/^\/n\/[a-z0-9]{1,12}$/.test(path)))
  throw new Error("No se pudo confirmar la lista de series pendientes.");
await appendFile(process.env.GITHUB_OUTPUT, "targets=" + paths.join(",") + "\n");
await appendFile(process.env.GITHUB_STEP_SUMMARY,
  `### Recuperación de las ${slot} en Lima\n\n${paths.length} series pendientes para este turno.\n`);
