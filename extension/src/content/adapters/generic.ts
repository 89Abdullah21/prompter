import type { SiteId } from "../../shared/sites";
import { isUsable, readText, writeText } from "./dom";
import type { SiteAdapter } from "./types";

const EDITABLE = 'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';
/** Some chats use a one-line field. Search boxes do too, so it must be wide and the only option. */
const ONE_LINE = 'input[type="text"], input:not([type])';
const MIN_ONE_LINE_WIDTH = 400;
/** Narrower boxes are things like rename fields, not a chat input. */
const MIN_WIDTH = 180;

function isCandidate(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement) || !el.matches(EDITABLE)) return false;
  if (el instanceof HTMLTextAreaElement && (el.disabled || el.readOnly)) return false;
  // Only the outermost editable element holds the whole text.
  if (el.parentElement?.closest(EDITABLE) || el.closest('[aria-hidden="true"]')) return false;
  return isUsable(el) && el.getBoundingClientRect().width >= MIN_WIDTH;
}

function findOneLine(): HTMLElement | null {
  const isWide = (el: HTMLElement) => isUsable(el) && el.getBoundingClientRect().width >= MIN_ONE_LINE_WIDTH;
  return [...document.querySelectorAll<HTMLInputElement>(ONE_LINE)].find((el) => !el.readOnly && isWide(el)) ?? null;
}

/**
 * Works on any chat without knowing its markup. Uses the text box the user last typed in;
 * before that, the lowest one on the page, which is where chats keep their input.
 */
export function createGenericAdapter(site: SiteId): SiteAdapter {
  // Clicking our button moves focus away from the text box, so remember which one it was.
  let lastFocused: HTMLElement | null = null;

  const findInput = () => {
    const focused = document.activeElement?.closest<HTMLElement>(EDITABLE) ?? null;
    if (isCandidate(focused)) lastFocused = focused;
    if (lastFocused?.isConnected && isCandidate(lastFocused)) return lastFocused;

    let lowest: HTMLElement | null = null;
    for (const el of document.querySelectorAll(EDITABLE)) {
      if (!isCandidate(el)) continue;
      if (!lowest || el.getBoundingClientRect().bottom > lowest.getBoundingClientRect().bottom) lowest = el;
    }
    return lowest ?? findOneLine();
  };

  return { site, findInput, getText: readText, setText: writeText };
}
