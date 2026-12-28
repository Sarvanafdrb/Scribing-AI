const PRODUCTION_API_ORIGIN = "https://scribing-ai-api.onrender.com";

const stripTrailingSlash = (value: string) => value.replace(/\/$/, "");

export const resolveDirectApiOrigin = () => {
  const explicit = process.env.NEXT_PUBLIC_API_DIRECT_URL?.trim();
  if (explicit) {
    return stripTrailingSlash(explicit).replace(/\/api$/, "");
  }

  const publicApi = process.env.NEXT_PUBLIC_API_URL?.trim() || "";
  if (/^https?:\/\//i.test(publicApi)) {
    return stripTrailingSlash(publicApi).replace(/\/api$/, "");
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      return PRODUCTION_API_ORIGIN;
    }
  }

  return "";
};

let wakePromise: Promise<void> | null = null;

/**
 * Render Free services sleep after idle time. Requests that arrive through
 * Vercel's shared proxy IPs can be refused with 429 hibernate-rate-limited
 * and will not wake the service. A direct browser request uses the visitor IP
 * and starts the spin-up.
 */
export const wakeApiIfNeeded = async () => {
  const origin = resolveDirectApiOrigin();
  if (!origin) return;

  if (!wakePromise) {
    wakePromise = fetch(`${origin}/health`, {
      method: "GET",
      mode: "cors",
      cache: "no-store",
    })
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        wakePromise = null;
      });
  }

  await wakePromise;
};
