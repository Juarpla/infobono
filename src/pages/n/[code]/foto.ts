import type { APIRoute } from "astro";
import { getFlyer } from "../../../editorial/media";
import { getFlyerPhoto } from "../../../editorial/flyer-photo";
import { coverImage } from "../../../editorial/flyer-store";

export const GET: APIRoute = async (context) => {
  const flyer = await getFlyer(context, "n", context.params.code ?? "");
  if (!flyer) return new Response(null, { status: 404 });
  const photo = flyer.photoIllustrative
    ? await coverImage(flyer.sharePath)
    : flyer.photo ? await getFlyerPhoto(flyer.photo) : null;
  return photo
    ? new Response(photo, {
        headers: {
          "Content-Type": photo.type,
          "Cache-Control": flyer.photoIllustrative ? "no-cache" : "public, max-age=3600, stale-while-revalidate=86400",
          "X-Content-Type-Options": "nosniff",
        },
      })
    : context.redirect(flyer.image, 302);
};
