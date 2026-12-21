import { useState, type FormEvent } from "react";
import { saveSettings } from "../shared/storage";
import type { EnhanceStyle, Settings, SiteId } from "../shared/types";

const SITES: { id: SiteId; label: string }[] = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "claude", label: "Claude" },
];

function isHttpUrl(value: string): boolean {
  return URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);
}

export function Options({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (change: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...change }));
    setStatus(null);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = { ...settings, backendUrl: settings.backendUrl.trim(), secret: settings.secret.trim() };
    if (!isHttpUrl(cleaned.backendUrl)) {
      setStatus({ ok: false, text: "Backend URL must start with http:// or https://" });
      return;
    }
    try {
      await saveSettings(cleaned);
      setSettings(cleaned);
      setStatus({ ok: true, text: "Saved" });
    } catch {
      setStatus({ ok: false, text: "Could not save. Try again." });
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <h1>AI Prompt Enhancer</h1>

      <label className="field">
        Backend URL
        <input type="url" value={settings.backendUrl} onChange={(e) => update({ backendUrl: e.target.value })} />
      </label>

      <label className="field">
        Shared secret
        <input
          type="password"
          autoComplete="off"
          value={settings.secret}
          onChange={(e) => update({ secret: e.target.value })}
        />
        <small>
          Must match <code>ENHANCER_SECRET</code> in <code>server/.env.local</code>.
        </small>
      </label>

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

      <fieldset>
        <legend>Enabled sites</legend>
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
      </fieldset>

      <div className="actions">
        <button type="submit">Save</button>
        <span role="status" className={status?.ok ? "ok" : "bad"}>
          {status?.text}
        </span>
      </div>
    </form>
  );
}
