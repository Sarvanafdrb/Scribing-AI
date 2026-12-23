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
