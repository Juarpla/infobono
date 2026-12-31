import sharp from "sharp";
import { getFlyerPhoto } from "../../src/editorial/flyer-photo.ts";
import { photoPublisher } from "../../src/editorial/source-photo.mjs";

const selectors = {
  gob: "img.feed-cover-img",
  andina: ".fotoposicion img",
  elperuano: "main img.fotoh, #contenido figure img",
  tvperu: 'main img[src*="/styles/noticia/public/web/noticias/imagen/"]',
  congreso: ".bloque-central-single .imagen img, .contenido-single figure img",
};

export function photoCandidates($, url, publisher, thumbnail = "") {
  const candidates = new Set();
  function add(value) {
    if (!value) return;
    try {
      const image = new URL(value, url).href;
      if (photoPublisher(image) === publisher) candidates.add(image);
    } catch {
      // A malformed preview must not prevent reading the article.
    }
  }
  for (const selector of ['meta[property="og:image:secure_url"]', 'meta[property="og:image"]',
    'meta[name="twitter:image"], meta[property="twitter:image"]', 'link[rel="image_src"]']) {
    $(selector).each((_, node) => add($(node).attr("content") || $(node).attr("href")));
  }
  $('script[type="application/ld+json"]').each((_, node) => {
    try {
      const data = JSON.parse($(node).text());
      for (const item of data?.["@graph"] ?? [data].flat()) {
        if (!/^(?:NewsArticle|Article|ReportageNewsArticle)$/.test(item?.["@type"])) continue;
        for (const image of [item.image].flat()) add(image?.url ?? image?.contentUrl ?? image);
      }
    } catch {
      // Try the publisher's article markup below.
    }
  });
  $(selectors[publisher]).each((_, node) => {
    add($(node).attr("data-src"));
    add($(node).attr("src"));
  });
  add(thumbnail);
  return [...candidates].slice(0, 3);
}

export async function firstAvailablePhoto(candidates) {
  for (const url of candidates) {
    const photo = await getFlyerPhoto(url);
    if (!photo) continue;
    try {
      const { format, width, height } = await sharp(Buffer.from(await photo.arrayBuffer())).metadata();
      if (["jpeg", "png", "webp"].includes(format) && width > 1 && height > 1) return url;
    } catch {
      // A broken image should not discard an otherwise valid story.
    }
  }
  return "";
}
