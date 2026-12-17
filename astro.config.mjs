// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://infobono.com",
  devToolbar: { enabled: false },
  output: "server",
  adapter: cloudflare({ imageService: "passthrough" }),
  session: false,
});
