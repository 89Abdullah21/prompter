import { findFirst, readText, writeText } from "./dom";
import type { SiteAdapter } from "./types";

// Update this list if the button stops appearing on ChatGPT. Most specific first.
const SELECTORS = [
  '#prompt-textarea[contenteditable="true"]',
  "textarea#prompt-textarea",
  'form .ProseMirror[contenteditable="true"]',
  'form [contenteditable="true"][role="textbox"]',
  'form div[contenteditable="true"]',
  "form textarea",
  'main .ProseMirror[contenteditable="true"]',
] as const;

export const chatgptAdapter: SiteAdapter = {
  site: "chatgpt",
  findInput: () => findFirst(SELECTORS),
  getText: readText,
  setText: writeText,
};
