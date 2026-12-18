import type { APIRoute } from "astro";
import { findNewsShareTarget } from "../../news-articles";

export const GET: APIRoute = ({ params, redirect }) => {
  const target = findNewsShareTarget(params.code ?? "");
  return target ? redirect(target, 302) : new Response(null, { status: 404 });
};
