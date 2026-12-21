import { findFirst, readText, writeText } from "./dom";
import type { SiteAdapter } from "./types";

// Update this list if the button stops appearing on Claude. Most specific first.
const SELECTORS = [
  '[data-testid="chat-input"][contenteditable="true"]',
  'fieldset .ProseMirror[contenteditable="true"]',
  '.ProseMirror[contenteditable="true"]',
  '[contenteditable="true"][role="textbox"]',
  'div[contenteditable="true"]',
  "fieldset textarea",
] as const;

export const claudeAdapter: SiteAdapter = {
  site: "claude",
  findInput: () => findFirst(SELECTORS),
  getText: readText,
  setText: writeText,
};
