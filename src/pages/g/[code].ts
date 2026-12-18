import type { APIRoute } from "astro";
import guides from "../../guides.json";
import { guidePath } from "../../seo";

const guideShareTargets = new Map(
  guides.map(({ id, shareCode }) => [shareCode, guidePath(id)]),
);

export const GET: APIRoute = ({ params, redirect }) => {
  const target = guideShareTargets.get(params.code ?? "");
  return target ? redirect(target, 302) : new Response(null, { status: 404 });
};
