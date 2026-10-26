import { defineConfig } from "vite";
import { resolve } from "node:path";
const dataOrigin = process.env.VITE_DATA_BASE_URL
  ? new URL(process.env.VITE_DATA_BASE_URL).origin
  : "";
export default defineConfig({
  plugins: [
    {
      name: "preconnect-data-origin",
      transformIndexHtml: () =>
        dataOrigin
          ? [
              {
                tag: "link",
                attrs: { rel: "preconnect", href: dataOrigin, crossorigin: "" },
                injectTo: "head-prepend",
              },
            ]
          : [],
    },
  ],
  base: process.env.SITE_BASE || "./",
  build: {
    rollupOptions: {
      input: {
        map: resolve(import.meta.dirname, "index.html"),
        about: resolve(import.meta.dirname, "about.html"),
      },
    },
  },
});
