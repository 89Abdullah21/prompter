import { siteForHost } from "../../shared/sites";
import { chatgptAdapter } from "./chatgpt";
import { claudeAdapter } from "./claude";
import { createGenericAdapter } from "./generic";
import type { SiteAdapter } from "./types";

export function getAdapter(hostname: string): SiteAdapter {
  const site = siteForHost(hostname);
  if (site === "chatgpt") return chatgptAdapter;
  if (site === "claude") return claudeAdapter;
  return createGenericAdapter(site);
}

export { sameContent } from "./dom";
export type { SiteAdapter } from "./types";
