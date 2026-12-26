import { connection } from "next/server";
import { getSetting, SETTING_NAMES, SETTINGS_PLACE } from "@/lib/config";

export default async function StatusPage() {
  // Read the environment per request, not at build time.
  await connection();
  // Show only whether each setting is set, never its value.
  const missing = SETTING_NAMES.filter((name) => !getSetting(name));

  return (
    <main>
      <h1>AI Prompt Enhancer backend</h1>
      <p>
        {missing.length === 0
          ? "✅ Running and ready. Next, enter this address and your shared secret on the extension's Options page."
          : `⚠️ Running, but some settings are missing. Add them to ${SETTINGS_PLACE}, then restart or redeploy.`}
      </p>
      <ul>
        {SETTING_NAMES.map((name) => (
          <li key={name}>
            <code>{name}</code>: {missing.includes(name) ? "missing" : "set"}
          </li>
        ))}
      </ul>
    </main>
  );
}
