const CLIENT_IP_HEADERS = [
  // Vercel overwrites this on inbound traffic; prefer it over caller-supplied values.
  "x-vercel-forwarded-for",
  "x-real-ip",
  "x-forwarded-for",
] as const;

export const PROXY_CLIENT_IP_HEADERS = [
  "x-forwarded-for",
  "x-real-ip",
  "x-vercel-forwarded-for",
  "x-client-ip",
] as const;

const firstHop = (value: string) => value.split(",")[0]?.trim() || "";

export const resolveClientIpFromHeaders = (
  headers: Headers | { get(name: string): string | null },
): string => {
  for (const name of CLIENT_IP_HEADERS) {
    const raw = headers.get(name);
    if (!raw) continue;
    const ip = firstHop(raw);
    if (ip) return ip;
  }
  return "";
};

/**
 * Preserve the browser client IP when Vercel proxies to Render.
 * Without this, Render sees only Vercel egress IPs and rate-limits everyone together.
 */
export const applyClientIpForwardingHeaders = (
  headers: Headers,
  requestHeaders: Headers | { get(name: string): string | null },
) => {
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.trim();
  const clientIp = resolveClientIpFromHeaders(requestHeaders);

  if (forwardedFor) {
    headers.set("x-forwarded-for", forwardedFor);
  } else if (clientIp) {
    headers.set("x-forwarded-for", clientIp);
  }

  if (clientIp) {
    headers.set("x-real-ip", clientIp);
    headers.set("x-client-ip", clientIp);
    headers.set("x-vercel-forwarded-for", clientIp);
  }
};
