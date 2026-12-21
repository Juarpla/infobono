export async function getFlyerPhoto(source: string) {
  // Request only raster uploads on the official CDN, with no redirects.
  if (!/^https:\/\/cdn\.www\.gob\.pe\/uploads\/document\/file\/\d+\/[\w%.-]+\.(?:png|jpe?g|webp)$/i.test(source))
    return null;

  try {
    const response = await fetch(source, {
      redirect: "manual",
      signal: AbortSignal.timeout(2500),
    });
    const type = response.headers.get("Content-Type") ?? "";
    if (!response.ok || !response.body || !/^image\/(?:jpeg|png|webp)$/i.test(type)) return null;
    const limit = 2 * 1024 * 1024;
    if (Number(response.headers.get("Content-Length")) > limit) return null;
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(new Uint8Array(value));
    }
    return size ? new Blob(chunks, { type }) : null;
  } catch {
    return null;
  }
}
