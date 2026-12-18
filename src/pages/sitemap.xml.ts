import type { APIRoute } from "astro";
import { getContentPaths } from "../editorial/database";
import { siteUrl } from "../seo";

export const GET: APIRoute = async (context) => {
  const paths = [
    "/",
    "/guias/",
    "/noticias/",
    "/nosotros/",
    "/privacidad/",
    ...(await getContentPaths(context)),
  ];
  const urls = paths.map(
    (path) =>
      "<url><loc>" +
      new URL(path, context.site ?? siteUrl).href +
      "</loc></url>",
  );
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.join("\n") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
