// @ts-check
import { defineConfig, envField } from "astro/config";
import node from "@astrojs/node";

// https://astro.build/config
export default defineConfig({
  vite: {
    build: {
      target: "es2015",
    },
  },
  site: "https://mystically.dev",
  adapter: node({ mode: "standalone" }),
  env: {
    schema: {
      DATABASE_URL: envField.string({ context: "server", access: "secret" }),
      MYPAYINDIA_SECRET_KEY: envField.string({
        context: "server",
        access: "secret",
      }),
      MYPAYINDIA_API_BASE: envField.string({
        context: "server",
        access: "secret",
        default: "https://mypayindia.com",
      }),
    },
  },
});
