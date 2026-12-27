import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";

export default defineConfig({
  srcDir: "./web/src",
  publicDir: "./web/public",
  outDir: "./dist",
  output: "static",
  integrations: [preact()],
  compressHTML: true,
  build: {
    inlineStylesheets: "auto",
  },
});
