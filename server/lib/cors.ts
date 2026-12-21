/** CORS headers for a request. Only browser-extension origins are allowed; web pages get none. */
export function corsHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = { Vary: "Origin" };
  const origin = request.headers.get("origin");
  if (origin?.startsWith("chrome-extension://")) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "content-type, x-enhancer-secret";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}
