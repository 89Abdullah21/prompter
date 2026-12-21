// Builds the three parts of the extension into dist/. Pass --watch to rebuild on change.
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const configFile = fileURLToPath(new URL("../vite.config.ts", import.meta.url));
const watch = process.argv.includes("--watch") ? {} : null;

await rm(new URL("../dist", import.meta.url), { recursive: true, force: true });
await Promise.all(["background", "content", "options"].map((mode) => build({ configFile, mode, build: { watch } })));
