// Runs the Next.js CLI with server/.env.local as the only source of settings.
// Next.js lets variables already set in the operating system win over .env.local, and the Gemini SDK
// sends requests to GOOGLE_GEMINI_BASE_URL when it is set. Dropping them here keeps requests going
// straight to Google with the key from .env.local.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const IGNORED = ["GEMINI_API_KEY", "GEMINI_MODEL", "ENHANCER_SECRET", "GOOGLE_GEMINI_BASE_URL"];

const env = { ...process.env };
for (const name of Object.keys(env)) {
  // Windows variable names are case-insensitive.
  if (IGNORED.includes(name.toUpperCase())) delete env[name];
}

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], { stdio: "inherit", env });
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
