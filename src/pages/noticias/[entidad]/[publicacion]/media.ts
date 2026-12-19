import type { APIRoute } from "astro";
import { getArticleBySlug } from "../../../../editorial/database";

export const GET: APIRoute = async (context) => {
  const { entidad = "", publicacion = "" } = context.params;
  const article = await getArticleBySlug(context, entidad, publicacion);
  return article
    ? context.redirect(`/n/${article.share_code}/media`, 302)
    : new Response(null, { status: 404 });
};
