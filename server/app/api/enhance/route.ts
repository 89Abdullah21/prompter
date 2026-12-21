import { corsHeaders } from "@/lib/cors";
import { EnhanceError, enhancePrompt } from "@/lib/gemini";
import { enhanceRequestSchema } from "@/lib/schema";
import { secretMatches } from "@/lib/secret";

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

  const { ENHANCER_SECRET, GEMINI_API_KEY, GEMINI_MODEL } = process.env;
  if (!ENHANCER_SECRET) {
    return reply(500, { error: "ENHANCER_SECRET is not set in server/.env.local." });
  }
  if (!secretMatches(request.headers.get("x-enhancer-secret"), ENHANCER_SECRET)) {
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

  if (!GEMINI_API_KEY || !GEMINI_MODEL) {
    return reply(500, { error: "GEMINI_API_KEY or GEMINI_MODEL is not set in server/.env.local." });
  }

  try {
    const enhanced = await enhancePrompt({
      prompt,
      style,
      apiKey: GEMINI_API_KEY,
      model: GEMINI_MODEL,
      signal: request.signal,
    });
    return reply(200, { enhanced });
  } catch (error) {
    if (error instanceof EnhanceError) return reply(error.status, { error: error.message });
    return reply(500, { error: "Unexpected server error." });
  }
}
