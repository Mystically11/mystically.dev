// @ts-check
import { defineConfig, envField } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import node from "@astrojs/node";

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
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
        access: "public",
        default: "https://staging.mypayindia.com",
      }),
    },
  },
});
