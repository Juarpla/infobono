import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "infobono",
    compatibilityDate: "2026-12-10",
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
  },
});
