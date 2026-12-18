import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "infobono",
    compatibilityDate: "2026-12-10",
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    env: {
      DB: bindings.d1({ id: "025622dc-02f4-4c5b-9b03-ade76f7ec8c4" }),
    },
  },
});
