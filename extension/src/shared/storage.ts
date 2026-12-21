import { DEFAULT_SETTINGS, type Settings } from "./types";

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get<Partial<Settings>>(null);
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    enabledSites: { ...DEFAULT_SETTINGS.enabledSites, ...stored.enabledSites },
  };
}

export function saveSettings(settings: Settings): Promise<void> {
  return chrome.storage.sync.set(settings);
}

/** Calls back with fresh settings whenever they change. Returns an unsubscribe function. */
export function onSettingsChanged(callback: (settings: Settings) => void): () => void {
  const listener = () => void loadSettings().then(callback);
  chrome.storage.sync.onChanged.addListener(listener);
  return () => chrome.storage.sync.onChanged.removeListener(listener);
}
