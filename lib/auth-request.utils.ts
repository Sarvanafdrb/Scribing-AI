const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/register-org",
  "/auth/refresh-token",
  "/auth/forgot-password",
  "/auth/reset-password",
];

export const getRequestPath = (url: string | undefined, apiBaseUrl: string) => {
  if (!url) return "";
  return url.replace(apiBaseUrl, "").split("?")[0];
};

const isPublicInvitationAcceptRequest = (path: string) =>
  path === "/invitations/accept" || path.startsWith("/invitations/accept/");

export const isPublicAuthRequest = (
  url: string | undefined,
  apiBaseUrl: string,
) => {
  const path = getRequestPath(url, apiBaseUrl);
  if (isPublicInvitationAcceptRequest(path)) {
    return true;
  }
  return PUBLIC_AUTH_PATHS.some(
    (authPath) => path === authPath || path.endsWith(authPath),
  );
};

export const shouldRetryUnauthorizedRequest = (
  url: string | undefined,
  apiBaseUrl: string,
  alreadyRetried: boolean,
) => {
  if (alreadyRetried) return false;
  return !isPublicAuthRequest(url, apiBaseUrl);
};

export const shouldRetryRateLimitedRequest = () => false;

export const MAX_API_WAKE_RETRIES = 8;

export const shouldRetryApiWakingRequest = (retryCount = 0) =>
  retryCount < MAX_API_WAKE_RETRIES;

const readHeader = (
  headers: Record<string, unknown> | undefined,
  name: string,
) => {
  if (!headers) return "";
  const direct = headers[name] ?? headers[name.toLowerCase()];
  if (typeof direct === "number") return String(direct);
  if (typeof direct === "string") return direct;
  return "";
};

export const getRateLimitRetrySeconds = (
  headers: Record<string, unknown> | undefined,
) => {
  const reset = Number(
    readHeader(headers, "ratelimit-reset") ||
      readHeader(headers, "retry-after"),
  );
  if (!Number.isFinite(reset) || reset <= 0) return 0;
  return Math.ceil(reset);
};
