import type { WriteMethod } from "./types";

/** Input detection, reading and writing shared by the site adapters. */

export function isUsable(el: HTMLElement): boolean {
  const { width, height } = el.getBoundingClientRect();
  return width > 0 && height > 0 && getComputedStyle(el).visibility !== "hidden";
}

/** First visible match, trying selectors from most to least specific. */
export function findFirst(selectors: readonly string[]): HTMLElement | null {
  for (const selector of selectors) {
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      if (isUsable(el)) return el;
    }
  }
  return null;
}

const SELECTION_MS = 120;

const BLOCK_TAGS = new Set(["P", "DIV", "LI", "UL", "OL", "PRE", "BLOCKQUOTE", "H1", "H2", "H3", "H4", "H5", "H6"]);

/**
 * Reads an input as plain text. `innerText` is unsuitable for rich editors: it adds a blank
 * line between paragraphs, so text would gain newlines on each replace/undo.
 */
export function readText(el: HTMLElement): string {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) return el.value;
  return blockText(el).replace(/\u00a0/g, " ").replace(/[\u200b\ufeff]/g, "");
}

function blockText(parent: Node): string {
  const lines: string[] = [];
  let inline: string | null = null; // The line being built from consecutive inline nodes.
  const endLine = () => {
    if (inline !== null) lines.push(inline);
    inline = null;
  };

  parent.childNodes.forEach((node) => {
    // Slate keeps its placeholder text inside the editable element.
    if (node instanceof HTMLElement && node.dataset.slatePlaceholder) return;
    if (node instanceof HTMLElement && BLOCK_TAGS.has(node.tagName)) {
      endLine();
      lines.push(listMarker(node) + blockText(node));
    } else if (node instanceof HTMLBRElement) {
      // Editors end empty blocks with a <br> that is only there to give the line height.
      const isFiller = node.classList.contains("ProseMirror-trailingBreak") || !node.nextSibling;
      if (!isFiller) inline = `${inline ?? ""}\n`;
    } else if (node instanceof HTMLElement) {
      inline = (inline ?? "") + blockText(node);
    } else if (node instanceof Text) {
      inline = (inline ?? "") + node.data;
    }
  });
  endLine();
  return lines.join("\n");
}

function listMarker(el: HTMLElement): string {
  const list = el.parentElement;
  if (el.tagName !== "LI" || !list) return "";
  if (!(list instanceof HTMLOListElement)) return "- ";
  return `${list.start + Array.prototype.indexOf.call(list.children, el)}. `;
}

/**
 * Whether two texts match, ignoring whitespace and punctuation. Editors may turn Markdown
 * markers such as "## " or "- " into real formatting, which is still a successful replace.
 */
export function sameContent(a: string, b: string): boolean {
  const essence = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "");
  return essence(a) === essence(b);
}

/**
 * Replaces the input's text so that the site's own editor state changes too. ProseMirror and
 * React keep state outside the DOM: assigning `textContent` or `value` directly gets reverted
 * on the next render, and the send button stays disabled.
 */
export async function writeText(el: HTMLElement, rawText: string, method: WriteMethod = "type"): Promise<void> {
  const text = rawText.replace(/\r\n?/g, "\n");
  el.focus();
  if (el instanceof HTMLTextAreaElement) writeField(el, text);
  // One-line fields drop line breaks, which would join the words on either side.
  else if (el instanceof HTMLInputElement) writeField(el, text.replace(/\s*\n\s*/g, " "));
  else await writeContentEditable(el, text, method);
}

function writeField(el: HTMLTextAreaElement | HTMLInputElement, text: string): void {
  // React overrides `value` on the element itself to track changes. Calling the prototype's
  // setter bypasses that, so React sees the input event as a real edit.
  const { prototype } = el instanceof HTMLInputElement ? HTMLInputElement : HTMLTextAreaElement;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

async function writeContentEditable(el: HTMLElement, text: string, method: WriteMethod): Promise<void> {
  const selection = getSelection();
  const range = document.createRange();
  range.selectNodeContents(el);
  selection?.removeAllRanges();
  selection?.addRange(range);
  // Editors such as Lexical and Slate copy the selection into their own state a moment later.
  // Writing before that would add to the old text instead of replacing it.
  await new Promise((resolve) => setTimeout(resolve, SELECTION_MS));

  // Slate shows typed multi-line text on screen but does not keep it, so nothing would be sent.
  if (method === "paste" || el.dataset.slateEditor) {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true, composed: true }));
    return;
  }

  // Deprecated, but still the only way to make an edit the browser treats as typed. ProseMirror
  // picks up the DOM change and updates its document. Insert everything in ONE call: inserting
  // line by line with "insertParagraph" looks like pressing Enter, which sends the message.
  if (document.execCommand("insertText", false, text)) return;

  // Fallback for editors that handle beforeinput themselves (they cancel it when they do).
  const init: InputEventInit = { inputType: "insertText", data: text, bubbles: true, composed: true };
  const handled = !el.dispatchEvent(new InputEvent("beforeinput", { ...init, cancelable: true }));
  if (handled) return;
  el.textContent = text;
  el.dispatchEvent(new InputEvent("input", init));
}
