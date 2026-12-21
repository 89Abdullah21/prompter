// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../src/background/enhance";
import type { EnhanceMessage } from "../src/shared/messages";
import { DEFAULT_SETTINGS } from "../src/shared/types";

const message: EnhanceMessage = { type: "enhance", prompt: "hello there", site: "claude" };
const settings = { ...DEFAULT_SETTINGS, secret: "s", backendUrl: "http://localhost:3000/" };

afterEach(() => vi.unstubAllGlobals());

describe("callBackend", () => {
  it("posts the prompt with the secret and returns the result", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ enhanced: "better" }));
    vi.stubGlobal("fetch", fetch);
    expect(await callBackend(message, settings)).toEqual({ ok: true, enhanced: "better" });
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3000/api/enhance");
    expect(init.headers).toMatchObject({ "x-enhancer-secret": "s" });
    expect(JSON.parse(init.body as string)).toEqual({ prompt: "hello there", style: "detailed", site: "claude" });
  });

  it.each([
    ["backend off", () => Promise.reject(new TypeError("Failed to fetch")), /not reachable at localhost:3000/],
    ["wrong secret", () => Promise.resolve(Response.json({ error: "x" }, { status: 401 })), /secret doesn't match/],
    ["server error", () => Promise.resolve(Response.json({ error: "Quota" }, { status: 429 })), /^Quota$/],
    ["non-JSON reply", () => Promise.resolve(new Response("<html>", { status: 500 })), /Unexpected reply.*500/],
  ])("explains: %s", async (_name, fetch, expected) => {
    vi.stubGlobal("fetch", fetch);
    expect(await callBackend(message, settings)).toEqual({ ok: false, error: expect.stringMatching(expected) });
  });

  it("asks for a secret before calling anything", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await callBackend(message, DEFAULT_SETTINGS)).ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
