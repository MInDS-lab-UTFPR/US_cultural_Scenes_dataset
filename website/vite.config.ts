import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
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
