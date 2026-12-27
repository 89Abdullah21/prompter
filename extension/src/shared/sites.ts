/**
 * AI chats supported out of the box. Every match pattern here must also be listed under
 * content_scripts in manifest.json (a test checks this).
 */
export const SITES = [
  { id: "chatgpt", label: "ChatGPT", matches: ["https://chatgpt.com/*", "https://chat.openai.com/*"] },
  { id: "claude", label: "Claude", matches: ["https://claude.ai/*"] },
  { id: "gemini", label: "Gemini", matches: ["https://gemini.google.com/*"] },
  { id: "copilot", label: "Microsoft Copilot", matches: ["https://copilot.microsoft.com/*", "https://copilot.com/*"] },
  { id: "perplexity", label: "Perplexity", matches: ["https://www.perplexity.ai/*"] },
  { id: "grok", label: "Grok", matches: ["https://grok.com/*"] },
  { id: "deepseek", label: "DeepSeek", matches: ["https://chat.deepseek.com/*"] },
  { id: "metaai", label: "Meta AI", matches: ["https://www.meta.ai/*"] },
  { id: "mistral", label: "Mistral", matches: ["https://chat.mistral.ai/*"] },
  { id: "qwen", label: "Qwen", matches: ["https://chat.qwen.ai/*"] },
  { id: "kimi", label: "Kimi", matches: ["https://www.kimi.com/*"] },
  { id: "zai", label: "Z.ai", matches: ["https://chat.z.ai/*"] },
  { id: "poe", label: "Poe", matches: ["https://poe.com/*"] },
  { id: "duckai", label: "Duck.ai", matches: ["https://duck.ai/*"] },
  { id: "huggingchat", label: "HuggingChat", matches: ["https://huggingface.co/chat/*"] },
  { id: "aistudio", label: "Google AI Studio", matches: ["https://aistudio.google.com/*"] },
] as const;

export type BuiltInSiteId = (typeof SITES)[number]["id"];
/** "other" is any site the user added on the Options page. */
export type SiteId = BuiltInSiteId | "other";

const hostOf = (pattern: string) => pattern.split("/")[2] ?? "";

/** The built-in site for a hostname, or "other". */
export function siteForHost(hostname: string): SiteId {
  return SITES.find((site) => site.matches.some((pattern) => hostOf(pattern) === hostname))?.id ?? "other";
}
