// @ts-check
import { defineConfig, envField } from "astro/config";
import node from "@astrojs/node";

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [
      {
        name: "client-target",
        configEnvironment(name) {
          if (name === "client") return { build: { target: "es2015" } };
        },
      },
    ],
    build: {
      cssTarget: ["safari12", "ios12", "chrome80", "edge80", "firefox78"],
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
      FORGEJO_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      FORGEJO_API_BASE: envField.string({
        context: "server",
        access: "secret",
        default: "https://forge.mystically.dev/api/v1",
      }),
      FORGEJO_REPO: envField.string({
        context: "server",
        access: "secret",
        default: "mystically/mystically.dev",
      }),
    },
  },
});
