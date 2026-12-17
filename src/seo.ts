export const siteName = "Infobono";
export const publisherName = "SocialpAI";
export const siteUrl = "https://infobono.com";
export const defaultDescription =
  "Encuentra bonos, becas y programas sociales del Perú. Consulta requisitos, pasos y novedades con enlaces a fuentes oficiales.";

export const shareImage = "/compartir/infobono.jpg";
export const guidePath = (id: string) => "/guias/" + id + "/";
export const guideImage = (id: string) => "/compartir/" + id + ".jpg";

export function shortDescription(text: string, maxLength = 155) {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1).replace(/\s+\S*$/, "") + "…";
}

export const siteEntity = {
  "@type": "WebSite",
  "@id": siteUrl + "/#sitio",
  url: siteUrl + "/",
  name: siteName,
  alternateName: "Infobono Perú",
  inLanguage: "es-PE",
  publisher: { "@id": siteUrl + "/#editor" },
};

export const publisherEntity = {
  "@type": "Organization",
  "@id": siteUrl + "/#editor",
  name: publisherName,
};
