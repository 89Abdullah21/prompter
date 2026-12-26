/** The value in .env.example. Anyone can read it there, so it never counts as a secret. */
const PLACEHOLDER_SECRET = "change-me";

export const SETTING_NAMES = ["GEMINI_API_KEY", "GEMINI_MODEL", "ENHANCER_SECRET"] as const;
export type SettingName = (typeof SETTING_NAMES)[number];

/** Where to change settings, for messages: the server runs both locally and on a hosting service. */
export const SETTINGS_PLACE = "server/.env.local or your host's environment variables";

/** Reads a setting per request. Returns undefined when it is missing or still the placeholder. */
export function getSetting(name: SettingName): string | undefined {
  const value = process.env[name]?.trim();
  if (!value || (name === "ENHANCER_SECRET" && value === PLACEHOLDER_SECRET)) return undefined;
  return value;
}
