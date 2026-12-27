/**
 * Sites the user added. The browser's own permission list is the only record of them, so what the
 * Options page shows can never disagree with what the extension is allowed to do.
 */
import { siteForHost } from "./sites";

const SCRIPT_ID = "custom-sites";

/** Turns what the user typed into a match pattern for that site, or explains why it can't. */
export function parseSite(input: string): { pattern: string } | { error: string } {
  const text = input.trim();
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  if (!text || !URL.canParse(url)) return { error: "Enter a site address, such as chat.example.com" };
  const { protocol, hostname } = new URL(url);
  if (protocol !== "https:") return { error: "Only https:// sites can be added." };
  // A "*" would ask for access to many sites at once.
  if (!/^[a-z\d-]+(\.[a-z\d-]+)+$/i.test(hostname)) return { error: "Enter a site address, such as chat.example.com" };
  if (siteForHost(hostname) !== "other") return { error: `${hostname} is already supported.` };
  return { pattern: `https://${hostname}/*` };
}

export const siteName = (pattern: string) => pattern.replace(/^https:\/\//, "").replace(/\/\*$/, "");

/** Match patterns of the sites the user added. */
export async function listCustomSites(): Promise<string[]> {
  const { host_permissions = [], content_scripts = [] } = chrome.runtime.getManifest();
  const builtIn = new Set<string>([...host_permissions, ...content_scripts.flatMap((script) => script.matches ?? [])]);
  const { origins = [] } = await chrome.permissions.getAll();
  return origins.filter((origin) => origin.startsWith("https://") && !builtIn.has(origin)).sort();
}

/** Makes the browser run the content script on exactly the sites the user added. */
async function registerNow(): Promise<void> {
  const matches = await listCustomSites();
  const registered = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  if (registered.length > 0) await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  if (matches.length === 0) return;
  await chrome.scripting.registerContentScripts([
    { id: SCRIPT_ID, matches, js: ["content.js"], runAt: "document_idle" },
  ]);
}

let queue: Promise<void> = Promise.resolve();

/** Runs one registration at a time: overlapping ones would register the same ID twice. */
export function registerCustomSites(): Promise<void> {
  queue = queue.then(registerNow, registerNow);
  return queue;
}
