// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../src/background/enhance";
import { backendUrlError } from "../src/shared/backend-url";
import type { EnhanceMessage } from "../src/shared/messages";
import { DEFAULT_SETTINGS } from "../src/shared/types";

const message: EnhanceMessage = { type: "enhance", prompt: "hello there", site: "claude" };
const settings = { ...DEFAULT_SETTINGS, secret: "s", backendUrl: "http://localhost:3000/" };

afterEach(() => vi.unstubAllGlobals());

describe("backendUrlError", () => {
  it.each(["http://localhost:3000", "http://127.0.0.1:8080/", "http://[::1]:3000", "https://my-app.vercel.app"])(
    "accepts %s",
    (url) => expect(backendUrlError(url)).toBeNull(),
  );
  it.each(["", "localhost:3000", "ftp://localhost", "http://my-app.vercel.app", "http://localhost.evil.example"])(
    "rejects %j",
    (url) => expect(backendUrlError(url)).not.toBeNull(),
  );
});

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

  it("points to Options, not the local start command, when a deployed backend is unreachable", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    const result = await callBackend(message, { ...settings, backendUrl: "https://my-app.vercel.app" });
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/my-app\.vercel\.app\. Check the Backend URL/) });
  });

  it("asks for a secret before calling anything", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await callBackend(message, DEFAULT_SETTINGS)).ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
