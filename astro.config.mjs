// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://infobono.com",
  redirects: {
    "/directorio": { destination: "/", status: 301 },
    "/revista": { destination: "/", status: 301 },
  },
  devToolbar: { enabled: false },
  prefetch: true,
  output: "server",
  adapter: cloudflare({ imageService: "passthrough" }),
  session: false,
});
