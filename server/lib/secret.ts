import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time comparison. Hashing first gives both buffers the same length. */
export function secretMatches(received: string | null, expected: string): boolean {
  if (!received) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(received), digest(expected));
}
