import type { SiteId } from "../../shared/sites";

/** How to put text into a rich editor: as if typed, or as if pasted. */
export type WriteMethod = "type" | "paste";

export interface SiteAdapter {
  site: SiteId;
  /** The chat input currently on screen, or null. */
  findInput(): HTMLElement | null;
  getText(el: HTMLElement): string;
  /** Replaces the whole input. Rich editors apply it asynchronously; confirm with `sameContent`. */
  setText(el: HTMLElement, text: string, method: WriteMethod): Promise<void>;
}
