import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OPTIONS, POST } from "@/app/api/enhance/route";
import { enhancePrompt } from "@/lib/gemini";
import { enhanceRequestSchema } from "@/lib/schema";

vi.mock("@/lib/gemini", async (original) => ({
  ...(await original<typeof import("@/lib/gemini")>()),
  enhancePrompt: vi.fn(),
}));

const valid = { prompt: "write a poem", style: "detailed", site: "claude" };

describe("enhanceRequestSchema", () => {
  it("accepts a valid request and the length limits", () => {
    expect(enhanceRequestSchema.safeParse(valid).success).toBe(true);
    expect(enhanceRequestSchema.safeParse({ ...valid, prompt: "x" }).success).toBe(true);
    expect(enhanceRequestSchema.safeParse({ ...valid, prompt: "x".repeat(8000) }).success).toBe(true);
  });

  it.each([
    ["empty prompt", { ...valid, prompt: "" }],
    ["blank prompt", { ...valid, prompt: " \n" }],
    ["8001 characters", { ...valid, prompt: "x".repeat(8001) }],
    ["non-string prompt", { ...valid, prompt: 5 }],
    ["unknown style", { ...valid, style: "fancy" }],
    ["non-string site", { ...valid, site: 5 }],
    ["overlong site", { ...valid, site: "x".repeat(51) }],
    ["missing fields", {}],
    ["null", null],
  ])("rejects %s", (_name, body) => {
    expect(enhanceRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("POST /api/enhance", () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});

  const post = (body: unknown, headers: Record<string, string> = { "x-enhancer-secret": "s3cret" }) =>
    POST(
      new Request("http://localhost:3000/api/enhance", {
        method: "POST",
        headers,
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );

  beforeEach(() => {
    vi.stubEnv("ENHANCER_SECRET", "s3cret");
    vi.stubEnv("GEMINI_API_KEY", "key");
    vi.stubEnv("GEMINI_MODEL", "model");
    vi.mocked(enhancePrompt).mockReset().mockResolvedValue("SECRET-OUTPUT");
    log.mockClear();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("returns the enhanced prompt", async () => {
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ enhanced: "SECRET-OUTPUT" });
  });

  it("rejects a missing or wrong secret without calling Gemini", async () => {
    expect((await post(valid, {})).status).toBe(401);
    expect((await post(valid, { "x-enhancer-secret": "nope" })).status).toBe(401);
    expect(enhancePrompt).not.toHaveBeenCalled();
  });

  it("refuses to run without a configured secret", async () => {
    vi.stubEnv("ENHANCER_SECRET", "");
    expect((await post(valid, { "x-enhancer-secret": "" })).status).toBe(500);
  });

  it("refuses the placeholder secret from .env.example", async () => {
    vi.stubEnv("ENHANCER_SECRET", "change-me");
    expect((await post(valid, { "x-enhancer-secret": "change-me" })).status).toBe(500);
    expect(enhancePrompt).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON and invalid bodies", async () => {
    expect((await post("{")).status).toBe(400);
    expect((await post({ ...valid, prompt: "" })).status).toBe(400);
  });

  it("never logs prompt or response text", async () => {
    await post({ ...valid, prompt: "SECRET-INPUT" });
    vi.mocked(enhancePrompt).mockRejectedValue(new Error("SECRET-INPUT leaked"));
    const failed = await post({ ...valid, prompt: "SECRET-INPUT" });
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toContain("SECRET");
    expect(log).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toContain("SECRET");
  });
});

describe("CORS", () => {
  const preflight = (origin: string) =>
    OPTIONS(new Request("http://localhost:3000/api/enhance", { method: "OPTIONS", headers: { origin } }));

  it("allows extension origins only", () => {
    const allowed = preflight("chrome-extension://abc");
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get("access-control-allow-origin")).toBe("chrome-extension://abc");
    expect(preflight("https://evil.example").headers.get("access-control-allow-origin")).toBeNull();
  });
});
