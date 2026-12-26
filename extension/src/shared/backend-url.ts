const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Whether the URL points at this computer. */
export function isLocalUrl(value: string): boolean {
  return URL.canParse(value) && LOCAL_HOSTS.has(new URL(value).hostname);
}

/** Explains what is wrong with a backend URL, or returns null if it can be used. */
export function backendUrlError(value: string): string | null {
  if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol)) {
    return "Backend URL must start with http:// or https://";
  }
  // The secret and the prompt travel in the request, so they must be encrypted off this computer.
  if (new URL(value).protocol === "http:" && !isLocalUrl(value)) {
    return "Use https:// for a backend that isn't on this computer.";
  }
  return null;
}
