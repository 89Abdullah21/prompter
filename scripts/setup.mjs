// Creates server/.env.local: asks for the Gemini key and makes up the shared secret.
// Safe to run again: it keeps values that are already set.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const envFile = new URL("../server/.env.local", import.meta.url);
const exampleFile = new URL("../server/.env.example", import.meta.url);

let text = readFileSync(existsSync(envFile) ? envFile : exampleFile, "utf8");
const before = existsSync(envFile) ? text : null;

const linePattern = (name) => new RegExp(`^${name}=(.*)$`, "m");
const get = (name) => linePattern(name).exec(text)?.[1]?.trim() ?? "";
const set = (name, value) => {
  const line = `${name}=${value}`;
  // A replacer function, so that "$" in a value is not treated as a pattern.
  text = linePattern(name).test(text) ? text.replace(linePattern(name), () => line) : `${text.trimEnd()}\n${line}\n`;
};

if (!get("GEMINI_API_KEY")) {
  console.log("You need a Gemini API key. Create one at https://aistudio.google.com/apikey\n");
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const key = (await terminal.question("Paste your Gemini API key and press Enter: ")).trim();
  terminal.close();
  if (!key) {
    console.error("\nNo key entered, so nothing was saved. Run this again when you have one.");
    process.exit(1);
  }
  set("GEMINI_API_KEY", key);
}
if (!get("GEMINI_MODEL")) {
  set("GEMINI_MODEL", linePattern("GEMINI_MODEL").exec(readFileSync(exampleFile, "utf8"))[1].trim());
}
if (["", "change-me"].includes(get("ENHANCER_SECRET"))) set("ENHANCER_SECRET", randomBytes(32).toString("hex"));

if (text !== before) writeFileSync(envFile, text);

console.log(`
${text === before ? "Already set up." : "Saved to server/.env.local."}

Your shared secret (paste it into the extension's Options page):

  ${get("ENHANCER_SECRET").replace(/^(["'])(.*)\1$/, "$2")}
`);
