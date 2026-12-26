// Packs dist/ into release/ai-prompt-enhancer-<version>.zip, ready for the Chrome Web Store.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { zipSync } from "fflate";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const release = fileURLToPath(new URL("../../release", import.meta.url));

const files = {};
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  // Zip paths use forward slashes on every system.
  files[relative(dist, file).split(sep).join("/")] = await readFile(file);
}

const { version } = JSON.parse(await readFile(join(dist, "manifest.json"), "utf8"));
const output = join(release, `ai-prompt-enhancer-${version}.zip`);
await mkdir(release, { recursive: true });
await writeFile(output, zipSync(files, { level: 9 }));
console.log(`Created ${output}`);
