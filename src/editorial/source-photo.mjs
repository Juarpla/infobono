// Only the article image directories of the supported publishers can be fetched
// by the Worker. Do not follow redirects or allow arbitrary URLs from metadata.
const origins = {
  "cdn.www.gob.pe": ["gob", /^\/uploads\/document\/file\/\d+\//],
  "portal.andina.pe": ["andina", /^\/edpfotografia\d*\/(?:thumbnail|images)\/\d{4}\/\d{2}\/\d{2}\//i],
  "elperuano.pe": ["elperuano", /^\/fotografia\/+(?:thumbnail|images)\/\d{4}\/\d{2}\/\d{2}\//i],
  "www.tvperu.gob.pe": ["tvperu", /^\/sites\/default\/files\/(?:styles\/[\w-]+\/public\/)?web\/noticias\/imagen\//],
  "comunicaciones.congreso.gob.pe": ["congreso", /^\/wpuploads\/\d{4}\/\d{2}\//],
};

export function photoPublisher(value) {
  if (!value || value.length > 1024) return null;
  try {
    const url = new URL(value);
    if (url.href !== value || url.protocol !== "https:" || url.port || url.username || url.password || url.hash)
      return null;
    const host = url.hostname === "tvperu.gob.pe" ? "www.tvperu.gob.pe" : url.hostname;
    if (!Object.hasOwn(origins, host)) return null;
    const [publisher, folder] = origins[host];
    if (url.search && !(publisher === "tvperu" && /^\?itok=[\w-]+$/.test(url.search))) return null;
    if (!folder.test(url.pathname) || /%(?:2f|5c|25|00)/i.test(url.pathname)) return null;
    const name = decodeURIComponent(url.pathname.split("/").pop());
    if (!/^[\p{L}\p{M}\d_ .(),-]+\.(?:png|jpe?g|webp)$/iu.test(name)) return null;
    return publisher;
  } catch {
    return null;
  }
}

// Published before the press reader preserved photos in D1. Never override a
// stored photo or rewrite previously approved slide text.
const archived = new Map([
  ["m2rksmgz82v", "https://elperuano.pe/fotografia/thumbnail/2026/12/30/000404832M.jpg"],
  ["m2bkcugebe9", "https://portal.andina.pe/EDPfotografia3/Thumbnail/2026/12/30/001344025W.webp"],
  ["m1kfs460bbj", "https://elperuano.pe/fotografia/thumbnail/2026/12/29/000404650M.jpg"],
  ["m1vl9qdhrea", "https://elperuano.pe/fotografia/thumbnail/2026/12/25/000404346M.jpg"],
  ["m1xecqy0971", "https://portal.andina.pe/EDPfotografia3/Thumbnail/2026/12/02/001336408W.webp"],
  ["m12fzkj2kqa", "https://elperuano.pe/fotografia/thumbnail/2026/12/22/000404037M.jpg"],
  ["m0ngxuz4dn8", "https://elperuano.pe/fotografia/thumbnail/2026/12/20/000403818M.jpg"],
]);

export function sourcePhoto(code, image) {
  return image || archived.get(code) || "";
}
