import type { APIRoute } from "astro";
import { getShareTarget } from "../../editorial/database";

export const GET: APIRoute = async (context) => {
  const code = context.params.code ?? "";
  const target = /^[a-z0-9]{1,12}$/.test(code)
    ? await getShareTarget(context, "g", code)
    : null;
  return target
    ? context.redirect(target, 302)
    : new Response(null, { status: 404 });
};
