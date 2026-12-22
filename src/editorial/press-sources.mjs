export const pressSources = {
  andina: {
    agency: "Andina",
    origin: "https://andina.pe",
    listings: ["/agencia/", "/agencia/seccion-economia-2.aspx", "/agencia/seccion-regionales-4.aspx"],
    article: /^\/agencia\/noticia-([a-z0-9-]+)-([1-9]\d{0,9})\.aspx$/,
    numericId: true,
    body: ".columna.linknotas",
    title: "h1",
  },
  elperuano: {
    agency: "El Peruano",
    origin: "https://elperuano.pe",
    listings: ["/"],
    article: /^\/noticia\/([1-9]\d{0,9}-[a-z0-9-]+)$/,
    numericId: true,
    body: "#contenido",
    title: "h1",
  },
  tvperu: {
    agency: "TVPerú Noticias",
    origin: "https://www.tvperu.gob.pe",
    alternateOrigin: "https://tvperu.gob.pe",
    listings: ["/noticias", "/noticias/seccion/economia", "/noticias/seccion/nacionales"],
    article: /^\/noticias\/(?!seccion\/)[a-z0-9-]+\/([a-z0-9-]+)$/,
    body: ".edit-text-news",
    title: "h1:not(:has(a))",
  },
  congreso: {
    agency: "Congreso de la República",
    origin: "https://comunicaciones.congreso.gob.pe",
    listings: ["/noticias/"],
    article: /^\/noticias\/([a-z0-9-]+)\/$/,
    body: ".contenido-single",
    title: ".bloque-titulo h2",
  },
};

export function pressReference(url) {
  if (url.username || url.password) return null;
  for (const [agencyId, source] of Object.entries(pressSources)) {
    if (source.origin !== url.origin && source.alternateOrigin !== url.origin) continue;
    const match = url.pathname.match(source.article);
    if (!match) return null;
    const slug = match[1].replace(/-{2,}/g, "-");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 200) return null;
    const key = source.numericId ? match[2] ?? slug.split("-")[0] : slug;
    return {
      id: agencyId + "-" + key,
      agencyId,
      url: source.origin + url.pathname,
    path: "/noticias/" + agencyId + "/" + (match[2] ? key + "-" : "") + slug + "/",
    };
  }
  return null;
}
