import { photoPublisher } from "./source-photo.mjs";

export async function getFlyerPhoto(source: string) {
  if (!photoPublisher(source)) return null;

  try {
    const response = await fetch(source, {
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    const type = response.headers.get("Content-Type")?.split(";")[0].trim() ?? "";
    if (!response.ok || !response.body || !/^image\/(?:jpeg|png|webp)$/i.test(type)) return null;
    const limit = 5 * 1024 * 1024;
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
