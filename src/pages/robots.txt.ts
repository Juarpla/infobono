import type { APIRoute } from "astro";
import { siteUrl } from "../seo";

export const prerender = true;

export const GET: APIRoute = ({ site }) =>
  new Response(
    "User-agent: *\nAllow: /\nSitemap: " +
      new URL("/sitemap.xml", site ?? siteUrl).href +
      "\n",
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
