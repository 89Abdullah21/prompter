// Runs the Next.js CLI with the right source of settings.
//
// On your own computer, server/.env.local is the only source. Next.js lets variables already set in
// the operating system win over .env.local, so they are dropped here. On a hosting service there is
// no .env.local, and the settings come from the service's environment variables.
//
// GOOGLE_GEMINI_BASE_URL is always dropped: the Gemini SDK would send requests there, not to Google.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

const ignored = ["GOOGLE_GEMINI_BASE_URL"];
if (existsSync(new URL("../.env.local", import.meta.url))) {
  ignored.push("GEMINI_API_KEY", "GEMINI_MODEL", "ENHANCER_SECRET");
}

const env = { ...process.env };
for (const name of Object.keys(env)) {
  // Windows variable names are case-insensitive.
  if (ignored.includes(name.toUpperCase())) delete env[name];
}

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], { stdio: "inherit", env });
// Hosting services stop the app by signalling this process, so pass it on.
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
