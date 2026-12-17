import type { APIRoute } from "astro";
import guides from "../guides.json";
import { indexedNewsPaths } from "../news-articles";
import { guidePath, siteUrl } from "../seo";

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const paths = [
    "/",
    "/nosotros/",
    "/privacidad/",
    ...guides.map((guide) => guidePath(guide.id)),
    ...indexedNewsPaths,
  ];
  const urls = paths.map(
    (path) =>
      "<url><loc>" + new URL(path, site ?? siteUrl).href + "</loc></url>",
  );
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.join("\n") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
