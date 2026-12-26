import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin, type UserConfig } from "vite";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

const ICONS = [16, 32, 48, 128].map((size) => `icons/icon${size}.png`);

/** Copies manifest.json and the icons into dist and rebuilds when it changes in watch mode. */
function copyManifest(): Plugin {
  return {
    name: "copy-manifest",
    buildStart() {
      this.addWatchFile(path("manifest.json"));
    },
    async generateBundle() {
      const source = await readFile(path("manifest.json"), "utf8");
      this.emitFile({ type: "asset", fileName: "manifest.json", source });
      for (const fileName of ICONS) {
        this.emitFile({ type: "asset", fileName, source: await readFile(path(fileName)) });
      }
    },
  };
}

/** A script Chrome loads directly, so it must be one self-contained file with no imports. */
function singleFile(name: string, entry: string, plugins: Plugin[] = []): UserConfig {
  return {
    plugins: [react(), ...plugins],
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir: path("dist"),
      emptyOutDir: false,
      lib: { entry: path(entry), name: `enhancer_${name}`, formats: ["iife"], fileName: () => `${name}.js` },
    },
  };
}

// scripts/build.mjs runs one build per mode, all writing to dist/.
export default defineConfig(({ mode }) => {
  switch (mode) {
    case "background":
      return singleFile("background", "src/background/index.ts", [copyManifest()]);
    case "content":
      return singleFile("content", "src/content/index.tsx");
    default:
      return {
        root: path("src"),
        base: "./",
        plugins: [react()],
        build: {
          outDir: path("dist"),
          emptyOutDir: false,
          modulePreload: false,
          rolldownOptions: { input: path("src/options/index.html") },
        },
      };
  }
});
