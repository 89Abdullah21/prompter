import type { SiteId } from "../../shared/types";

export interface SiteAdapter {
  site: SiteId;
  /** The chat input currently on screen, or null. */
  findInput(): HTMLElement | null;
  getText(el: HTMLElement): string;
  /** Replaces the whole input. Rich editors apply it asynchronously; confirm with `sameContent`. */
  setText(el: HTMLElement, text: string): void;
}
