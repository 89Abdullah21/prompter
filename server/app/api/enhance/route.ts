import { getSetting, SETTINGS_PLACE } from "@/lib/config";
import { corsHeaders } from "@/lib/cors";
import { EnhanceError, enhancePrompt } from "@/lib/gemini";
import { enhanceRequestSchema } from "@/lib/schema";
import { secretMatches } from "@/lib/secret";

/** Seconds a hosting service may let this run. Leaves room for the 15 s Gemini timeout. */
export const maxDuration = 30;

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  let promptLength = 0;

  /** Sends the reply and logs metadata only. Never add prompt or response text here. */
  const reply = (status: number, body: { enhanced: string } | { error: string }) => {
    console.log(
      JSON.stringify({
        time: new Date(startedAt).toISOString(),
        status,
        promptLength,
        enhancedLength: "enhanced" in body ? body.enhanced.length : 0,
        latencyMs: Date.now() - startedAt,
      }),
    );
    return Response.json(body, { status, headers: { ...corsHeaders(request), "Cache-Control": "no-store" } });
  };

  const secret = getSetting("ENHANCER_SECRET");
  if (!secret) {
    return reply(500, { error: `ENHANCER_SECRET is missing or still "change-me". Set it in ${SETTINGS_PLACE}.` });
  }
  if (!secretMatches(request.headers.get("x-enhancer-secret"), secret)) {
    return reply(401, { error: "Invalid or missing shared secret." });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return reply(400, { error: "Request body must be valid JSON." });
  }
  const parsed = enhanceRequestSchema.safeParse(json);
  if (!parsed.success) {
    return reply(400, { error: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const { prompt, style } = parsed.data;
  promptLength = prompt.length;

  const apiKey = getSetting("GEMINI_API_KEY");
  const model = getSetting("GEMINI_MODEL");
  if (!apiKey || !model) {
    return reply(500, { error: `GEMINI_API_KEY or GEMINI_MODEL is missing. Set it in ${SETTINGS_PLACE}.` });
  }

  try {
    const enhanced = await enhancePrompt({
      prompt,
      style,
      apiKey,
      model,
      signal: request.signal,
    });
    return reply(200, { enhanced });
  } catch (error) {
    if (error instanceof EnhanceError) return reply(error.status, { error: error.message });
    return reply(500, { error: "Unexpected server error." });
  }
}
