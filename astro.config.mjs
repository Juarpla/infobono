// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  devToolbar: { enabled: false },
  output: "server",
  adapter: cloudflare({ imageService: "passthrough" }),
  session: false,
});
