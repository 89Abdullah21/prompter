import { ApiError, FinishReason, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { cleanOutput } from "./clean-output";
import { SETTINGS_PLACE } from "./config";
import { buildSystemPrompt, wrapUserPrompt } from "./enhancer-prompt";
import type { EnhanceStyle } from "./schema";

export const GEMINI_TIMEOUT_MS = 15_000;

/** An error whose message is safe to show to the user (it never contains prompt text). */
export class EnhanceError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "EnhanceError";
  }
}

interface EnhanceOptions {
  prompt: string;
  style: EnhanceStyle;
  apiKey: string;
  model: string;
  /** Aborts the Gemini call when the caller goes away. */
  signal: AbortSignal;
}

export async function enhancePrompt({ prompt, style, apiKey, model, signal }: EnhanceOptions): Promise<string> {
  const timeout = AbortSignal.timeout(GEMINI_TIMEOUT_MS);
  const ai = new GoogleGenAI({ apiKey, vertexai: false });

  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: wrapUserPrompt(prompt),
      config: {
        systemInstruction: buildSystemPrompt(style),
        abortSignal: AbortSignal.any([timeout, signal]),
        // Rewriting needs little reasoning, and less thinking means a faster reply.
        // Gemini 1.x and 2.x do not support thinkingLevel.
        ...(/^gemini-[12]\./.test(model) ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
      },
    });
  } catch (error) {
    if (timeout.aborted) throw new EnhanceError("Gemini took too long to respond. Try again.", 504);
    if (signal.aborted) throw new EnhanceError("Request cancelled.", 499);
    throw toEnhanceError(error);
  }

  const finishReason = response.candidates?.[0]?.finishReason;
  if (finishReason === FinishReason.MAX_TOKENS) {
    throw new EnhanceError("Gemini's reply was cut off. Try a shorter prompt.", 502);
  }
  const enhanced = cleanOutput(response.text ?? "");
  if (!enhanced) {
    const blocked = response.promptFeedback?.blockReason || (finishReason && finishReason !== FinishReason.STOP);
    throw blocked
      ? new EnhanceError("Gemini declined to process this prompt.", 422)
      : new EnhanceError("Gemini returned an empty reply. Try again.", 502);
  }
  return enhanced;
}

/** Maps SDK failures to fixed messages. The original message is dropped as it may echo the request. */
function toEnhanceError(error: unknown): EnhanceError {
  if (!(error instanceof ApiError)) {
    return new EnhanceError("Could not reach the Gemini API. Check the server's internet connection.", 502);
  }
  switch (error.status) {
    case 400:
    case 401:
    case 403:
      return new EnhanceError(
        `Gemini rejected the request (${error.status}). Check GEMINI_API_KEY and GEMINI_MODEL in ${SETTINGS_PLACE}.`,
        502,
      );
    case 404:
      return new EnhanceError(`Gemini model not found. Check GEMINI_MODEL in ${SETTINGS_PLACE}.`, 502);
    case 429:
      return new EnhanceError("Gemini rate limit or quota reached. Wait a moment and try again.", 429);
    default:
      return new EnhanceError(`Gemini API error (${error.status}). Try again.`, 502);
  }
}
