import { useEffect, useState } from "react";
import { listCustomSites, parseSite, siteName } from "../shared/custom-sites";

/** Lets the user turn the extension on for any other site. Changes apply at once, without Save. */
export function CustomSites() {
  const [sites, setSites] = useState<string[]>([]);
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const refresh = () => void listCustomSites().then(setSites);
    refresh();
    chrome.permissions.onAdded.addListener(refresh);
    chrome.permissions.onRemoved.addListener(refresh);
    return () => {
      chrome.permissions.onAdded.removeListener(refresh);
      chrome.permissions.onRemoved.removeListener(refresh);
    };
  }, []);

  const add = async () => {
    const site = parseSite(address);
    if ("error" in site) return setStatus({ ok: false, text: site.error });
    // Must be the first await: the browser only shows its prompt in direct response to a click.
    const granted = await chrome.permissions.request({ origins: [site.pattern] }).catch(() => false);
    if (!granted) return setStatus({ ok: false, text: "The browser did not allow access, so the site was not added." });
    setAddress("");
    setStatus({ ok: true, text: `Added ${siteName(site.pattern)}. Refresh its tab to start.` });
  };

  const remove = async (pattern: string) => {
    await chrome.permissions.remove({ origins: [pattern] });
    setStatus({ ok: true, text: `Removed ${siteName(pattern)}. Refresh its tab to finish.` });
  };

  return (
    <fieldset>
      <legend>Add another site</legend>
      <small>Works on most sites with a chat box. Your browser will ask you to allow each one.</small>
      <div className="add">
        <input
          type="text"
          aria-label="Site address"
          placeholder="chat.example.com"
          spellCheck={false}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // Would submit the settings form.
            void add();
          }}
        />
        <button type="button" onClick={() => void add()}>
          Add site
        </button>
      </div>
      {sites.length > 0 && (
        <ul className="custom">
          {sites.map((pattern) => (
            <li key={pattern}>
              {siteName(pattern)}
              <button type="button" aria-label={`Remove ${siteName(pattern)}`} onClick={() => void remove(pattern)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <span role="status" className={status?.ok ? "ok" : "bad"}>
        {status?.text}
      </span>
    </fieldset>
  );
}
