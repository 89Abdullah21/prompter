import { useEffect, useState } from "react";
import type { SiteAdapter } from "./adapters";

const THROTTLE_MS = 150;

export interface ChatInputState {
  /** Trimmed length of the current text. */
  length: number;
  /** Visible area of the input, in viewport pixels. */
  right: number;
  top: number;
  bottom: number;
}

/** The part of the input on screen: long prompts scroll inside a shorter container. */
function measure(adapter: SiteAdapter): ChatInputState | null {
  const el = adapter.findInput();
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  let top = Math.max(rect.top, 0);
  let bottom = Math.min(rect.bottom, innerHeight);
  let right = Math.min(rect.right, innerWidth);
  for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflowY === "visible") continue;
    const clip = parent.getBoundingClientRect();
    top = Math.max(top, clip.top);
    bottom = Math.min(bottom, clip.bottom);
    right = Math.min(right, clip.right);
  }
  if (bottom <= top) return null;
  return { length: adapter.getText(el).trim().length, right, top, bottom };
}

function isSame(a: ChatInputState | null, b: ChatInputState | null): boolean {
  if (!a || !b) return a === b;
  return a.length === b.length && a.right === b.right && a.top === b.top && a.bottom === b.bottom;
}

/**
 * Tracks the chat input across SPA navigation and re-renders. It looks the element up again on
 * every change instead of holding a reference, because both sites replace it without warning.
 */
export function useChatInput(adapter: SiteAdapter): ChatInputState | null {
  const [state, setState] = useState<ChatInputState | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      timer = undefined;
      const next = measure(adapter);
      setState((current) => (isSame(current, next) ? current : next));
    };
    // Runs at most once per interval, and still runs during a constant stream of mutations
    // (a reply being written), which would postpone a plain debounce indefinitely.
    const schedule = () => {
      timer ??= setTimeout(refresh, THROTTLE_MS);
    };

    // Our own UI is in a shadow root, so rendering it does not trigger this observer.
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    const events = ["input", "scroll", "transitionend"] as const;
    events.forEach((name) => document.addEventListener(name, schedule, { capture: true, passive: true }));
    addEventListener("resize", schedule);
    schedule();

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      events.forEach((name) => document.removeEventListener(name, schedule, { capture: true }));
      removeEventListener("resize", schedule);
    };
  }, [adapter]);

  return state;
}
