import { chatgptAdapter } from "./chatgpt";
import { claudeAdapter } from "./claude";
import type { SiteAdapter } from "./types";

const ADAPTERS: Record<string, SiteAdapter> = {
  "chatgpt.com": chatgptAdapter,
  "chat.openai.com": chatgptAdapter,
  "claude.ai": claudeAdapter,
};

export function getAdapter(hostname: string): SiteAdapter | null {
  return ADAPTERS[hostname] ?? null;
}

export { sameContent } from "./dom";
export type { SiteAdapter } from "./types";
