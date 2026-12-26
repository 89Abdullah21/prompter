import { isLocalUrl } from "../shared/backend-url";
import type { EnhanceMessage, EnhanceResult } from "../shared/messages";
import type { Settings } from "../shared/types";

/** Longer than the backend's own 15 s Gemini timeout, plus time for a hosted backend to wake up. */
const TIMEOUT_MS = 25_000;
const TIMED_OUT: EnhanceResult = { ok: false, error: "The backend took too long to respond. Try again." };

/** Calls the backend and turns every failure into a short message the UI can show. */
export async function callBackend(message: EnhanceMessage, settings: Settings): Promise<EnhanceResult> {
  if (!settings.secret) {
    return { ok: false, error: "No shared secret set. Click the extension's toolbar icon to open Options." };
  }

  const baseUrl = settings.backendUrl.replace(/\/+$/, "");
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}/api/enhance`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-enhancer-secret": settings.secret },
      body: JSON.stringify({ prompt: message.prompt, style: settings.style, site: message.site }),
      signal,
    });
    if (response.status === 401) {
      return { ok: false, error: "Shared secret doesn't match the backend's ENHANCER_SECRET. Check Options." };
    }

    const body = (await response.json().catch(() => null)) as { enhanced?: unknown; error?: unknown } | null;
    if (response.ok && typeof body?.enhanced === "string") return { ok: true, enhanced: body.enhanced };
    if (signal.aborted) return TIMED_OUT;
    return {
      ok: false,
      error: typeof body?.error === "string" ? body.error : `Unexpected reply from the backend (${response.status}).`,
    };
  } catch {
    if (signal.aborted) return TIMED_OUT;
    const host = URL.canParse(baseUrl) ? new URL(baseUrl).host : baseUrl;
    const hint = isLocalUrl(baseUrl) ? "Start it with `npm start`." : "Check the Backend URL in Options.";
    return { ok: false, error: `Backend not reachable at ${host}. ${hint}` };
  }
}
