import { useEffect, useEffectEvent, useRef, useState } from "react";
import { isTriggerMessage, requestEnhance } from "../shared/messages";
import { loadSettings, onSettingsChanged } from "../shared/storage";
import type { Settings } from "../shared/types";
import { sameContent, type SiteAdapter } from "./adapters";
import { EnhanceButton } from "./components/EnhanceButton";
import { PreviewPanel } from "./components/PreviewPanel";
import { Toast } from "./components/Toast";
import { useChatInput } from "./useChatInput";

const MIN_LENGTH = 5;
const BUTTON_HEIGHT = 28;
const GAP = 8;
/** Time for the site's editor to accept or revert a change before we check it. */
const SETTLE_MS = 150;

interface ToastState {
  id: number;
  message: string;
  isError: boolean;
  /** Text to restore; present only when the toast offers Undo. */
  original?: string;
}

export function App({ adapter }: { adapter: SiteAdapter }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastId = useRef(0);
  const input = useChatInput(adapter);
  const enabled = settings !== null && (adapter.site === "other" || settings.enabledSites[adapter.site]);

  useEffect(() => {
    void loadSettings().then(setSettings);
    return onSettingsChanged(setSettings);
  }, []);

  const notify = (message: string, extra: { isError?: boolean; original?: string } = {}) => {
    toastId.current += 1;
    setToast({ id: toastId.current, isError: false, message, ...extra });
  };
  const fail = (message: string) => notify(message, { isError: true });

  /** Writes to the chat input and confirms that the site's editor kept the text. */
  const write = async (text: string): Promise<boolean> => {
    // Some editors ignore or mangle typed multi-line text but handle a paste well.
    for (const method of ["type", "paste"] as const) {
      const el = adapter.findInput();
      if (!el) return false;
      await adapter.setText(el, text, method);
      await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
      // Look the input up again: the site may have re-rendered it.
      const current = adapter.findInput();
      if (current !== null && sameContent(adapter.getText(current), text)) return true;
    }
    return false;
  };

  const replace = async (enhanced: string) => {
    const el = adapter.findInput();
    // Read now rather than at request time, so Undo also restores edits made while waiting.
    const original = el ? adapter.getText(el) : "";
    if (await write(enhanced)) {
      setPreview(null);
      notify("Prompt enhanced", { original });
    } else {
      setPreview(enhanced);
      fail("Couldn't update the chat input. Use Copy and paste it instead.");
    }
  };

  const undo = async (original: string) => {
    setToast(null);
    if (!(await write(original))) fail("Couldn't restore the original text.");
  };

  const enhance = async () => {
    if (!settings || !enabled || loading || preview !== null) return;
    const el = adapter.findInput();
    if (!el) return fail("Couldn't find the chat input on this page.");
    const prompt = adapter.getText(el);
    if (prompt.trim().length < MIN_LENGTH) return fail("Type a longer prompt first.");

    setToast(null);
    setLoading(true);
    const result = await requestEnhance(prompt, adapter.site);
    setLoading(false);

    if (!result.ok) return fail(result.error);
    // Even with preview off, never silently overwrite text that changed during the request.
    const current = adapter.findInput();
    const unchanged = current !== null && adapter.getText(current) === prompt;
    if (settings.previewBeforeReplace || !unchanged) setPreview(result.enhanced);
    else await replace(result.enhanced);
  };

  const onMessage = useEffectEvent((message: unknown) => {
    if (isTriggerMessage(message)) void enhance();
  });
  useEffect(() => {
    const listener = (message: unknown) => onMessage(message);
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const previewOpen = preview !== null;
  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation(); // Escape can also stop a running reply on the page.
      setPreview(null);
    };
    addEventListener("keydown", onKeyDown, { capture: true });
    return () => removeEventListener("keydown", onKeyDown, { capture: true });
  }, [previewOpen]);

  if (!enabled) return null;

  // Sit in the input's bottom-right corner, centred vertically when it is a single line.
  const inset = input ? Math.min(6, (input.bottom - input.top - BUTTON_HEIGHT) / 2) : 0;
  const right = input ? Math.max(innerWidth - input.right + 6, GAP) : 16;
  const above = input ? innerHeight - input.top + GAP : 96;
  // An empty input means the message was sent, so there is nothing left to undo.
  const showToast = toast && !(toast.original !== undefined && input?.length === 0);

  return (
    <>
      {input && !previewOpen && (loading || input.length >= MIN_LENGTH) && (
        <div className="anchor" style={{ right, bottom: innerHeight - input.bottom + inset }}>
          <EnhanceButton loading={loading} onClick={() => void enhance()} />
        </div>
      )}
      <div className="anchor stack" style={{ right, bottom: above, maxHeight: innerHeight - above - GAP }}>
        {previewOpen && (
          <PreviewPanel text={preview} onReplace={() => void replace(preview)} onDismiss={() => setPreview(null)} />
        )}
        {showToast && (
          <Toast
            key={toast.id}
            message={toast.message}
            isError={toast.isError}
            onUndo={toast.original === undefined ? undefined : () => void undo(toast.original ?? "")}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </>
  );
}
