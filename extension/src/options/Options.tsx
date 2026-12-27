import { useState, type FormEvent } from "react";
import { callBackend } from "../background/enhance";
import { backendUrlError } from "../shared/backend-url";
import { saveSettings } from "../shared/storage";
import { SITES } from "../shared/sites";
import type { EnhanceStyle, Settings } from "../shared/types";
import { CustomSites } from "./CustomSites";

interface Status {
  kind: "ok" | "bad" | "busy";
  text: string;
}

export function Options({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial);
  const [showSecret, setShowSecret] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const busy = status?.kind === "busy";

  const update = (change: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...change }));
    setStatus(null);
  };

  /** Saves the form. Returns the saved settings, or null after showing what went wrong. */
  const save = async (): Promise<Settings | null> => {
    const cleaned = { ...settings, backendUrl: settings.backendUrl.trim(), secret: settings.secret.trim() };
    const problem = backendUrlError(cleaned.backendUrl);
    if (problem) {
      setStatus({ kind: "bad", text: problem });
      return null;
    }
    try {
      await saveSettings(cleaned);
      setSettings(cleaned);
      setStatus({ kind: "ok", text: "Saved" });
      return cleaned;
    } catch {
      setStatus({ kind: "bad", text: "Could not save. Try again." });
      return null;
    }
  };

  /** Enhances a tiny prompt for real, which checks the URL, the secret and the Gemini settings. */
  const saveAndTest = async () => {
    const saved = await save();
    if (!saved) return;
    setStatus({ kind: "busy", text: "Testing…" });
    const result = await callBackend(
      { type: "enhance", prompt: "Write a short poem about the sea", site: "chatgpt" },
      { ...saved, style: "concise" },
    );
    setStatus(
      result.ok
        ? { kind: "ok", text: "It works. Refresh any open AI chat tabs and start typing." }
        : { kind: "bad", text: result.error },
    );
  };

  return (
    <form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void save();
      }}
      noValidate
    >
      <h1>
        <img src="../icons/icon48.png" alt="" width="32" height="32" /> AI Prompt Enhancer
      </h1>

      {!initial.secret && (
        <p className="intro">
          <strong>Welcome!</strong> Start the backend, paste your shared secret below, then click{" "}
          <strong>Save and test</strong>.
        </p>
      )}

      <fieldset disabled={busy}>
        <legend>Connection</legend>
        <label className="field">
          Backend URL
          <input type="url" value={settings.backendUrl} onChange={(e) => update({ backendUrl: e.target.value })} />
          <small>
            <code>http://localhost:3000</code> on this computer, or the <code>https://</code> address you deployed to.
          </small>
        </label>

        <label className="field">
          Shared secret
          <input
            type={showSecret ? "text" : "password"}
            autoComplete="off"
            spellCheck={false}
            value={settings.secret}
            onChange={(e) => update({ secret: e.target.value })}
          />
          <small>
            Must match the backend&apos;s <code>ENHANCER_SECRET</code>. Run <code>npm run setup</code> to see it.
          </small>
        </label>
        <label className="check">
          <input type="checkbox" checked={showSecret} onChange={(e) => setShowSecret(e.target.checked)} />
          Show secret
        </label>
      </fieldset>

      <fieldset disabled={busy}>
        <legend>Behavior</legend>
        <label className="field">
          Enhancement style
          <select value={settings.style} onChange={(e) => update({ style: e.target.value as EnhanceStyle })}>
            <option value="detailed">Detailed</option>
            <option value="concise">Concise</option>
          </select>
        </label>

        <label className="check">
          <input
            type="checkbox"
            checked={settings.previewBeforeReplace}
            onChange={(e) => update({ previewBeforeReplace: e.target.checked })}
          />
          Preview before replacing my text
        </label>
      </fieldset>

      <fieldset disabled={busy}>
        <legend>Enabled sites</legend>
        <div className="sites">
          {SITES.map(({ id, label }) => (
            <label className="check" key={id}>
              <input
                type="checkbox"
                checked={settings.enabledSites[id]}
                onChange={(e) => update({ enabledSites: { ...settings.enabledSites, [id]: e.target.checked } })}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <CustomSites />

      <div className="actions">
        <button type="submit" disabled={busy}>
          Save
        </button>
        <button type="button" disabled={busy} onClick={() => void saveAndTest()}>
          Save and test
        </button>
      </div>
      <p role="status" className={status?.kind}>
        {status?.text}
      </p>
    </form>
  );
}
