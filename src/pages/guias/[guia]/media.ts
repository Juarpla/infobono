import type { APIRoute } from "astro";
import { getGuide } from "../../../editorial/database";

export const GET: APIRoute = async (context) => {
  const id = context.params.guia ?? "";
  const guide = /^[a-z0-9-]{1,100}$/.test(id) ? await getGuide(context, id) : null;
  return guide
    ? context.redirect(`/g/${guide.share_code}/media`, 302)
    : new Response(null, { status: 404 });
};
