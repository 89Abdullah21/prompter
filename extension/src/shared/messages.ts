import type { SiteId } from "./types";

/** Content script -> service worker. */
export interface EnhanceMessage {
  type: "enhance";
  prompt: string;
  site: SiteId;
}

/** Service worker -> content script, in reply to EnhanceMessage. */
export type EnhanceResult = { ok: true; enhanced: string } | { ok: false; error: string };

/** Service worker -> content script, when the keyboard shortcut is pressed. */
export interface TriggerMessage {
  type: "trigger-enhance";
}

function hasType(message: unknown, type: string): boolean {
  return typeof message === "object" && message !== null && (message as { type?: unknown }).type === type;
}

export const isEnhanceMessage = (message: unknown): message is EnhanceMessage => hasType(message, "enhance");
export const isTriggerMessage = (message: unknown): message is TriggerMessage => hasType(message, "trigger-enhance");

export async function requestEnhance(prompt: string, site: SiteId): Promise<EnhanceResult> {
  try {
    const message: EnhanceMessage = { type: "enhance", prompt, site };
    const result = await chrome.runtime.sendMessage<EnhanceMessage, EnhanceResult | undefined>(message);
    return result ?? { ok: false, error: "The extension did not respond. Try again." };
  } catch {
    // Reloading the extension orphans content scripts in tabs that are already open.
    return { ok: false, error: "The extension was reloaded. Refresh this page and try again." };
  }
}
