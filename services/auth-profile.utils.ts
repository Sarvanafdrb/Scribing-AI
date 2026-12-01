import type { AuthUser } from "@/types/auth.types";
import { normalizeAuthUser, toPersistedAuthUser } from "@/types/auth.types";

type MeResponseBody = {
  data?: AuthUser & { permissions?: string[] };
  user?: AuthUser & { permissions?: string[] };
  id?: string;
  permissions?: string[];
};

/** Parse `/auth/me` body (`successResponse` shape or bare user). */
export const extractUserFromMeResponse = (
  body: MeResponseBody | null | undefined,
): (AuthUser & { permissions?: string[] }) | null => {
  if (!body) return null;
  const candidate =
    body.data?.id
      ? body.data
      : body.user?.id
        ? body.user
        : body.id
          ? (body as AuthUser & { permissions?: string[] })
          : null;
  return candidate;
};

export const mergeAuthUserFromMePayload = (
  userData: AuthUser & { permissions?: string[] },
  previous?: AuthUser | null,
): AuthUser | null => {
  if (!userData?.id) return previous ?? null;

  const permissions = Array.isArray(userData.permissions)
    ? userData.permissions
    : previous?.permissions ?? [];

  return toPersistedAuthUser(
    normalizeAuthUser({
      ...userData,
      isSuperAdmin: Boolean(userData.isSuperAdmin),
      permissions,
      organizationName:
        userData.organizationName ||
        userData.organization?.name ||
        previous?.organizationName,
      organization: userData.isSuperAdmin
        ? null
        : userData.organization ?? previous?.organization ?? null,
    }),
  );
};

/** Reload role permissions from `/auth/me` into the auth store (after token refresh or role save). */
export const refreshAuthUserProfile = async (): Promise<void> => {
  const { authService } = await import("./auth.service");
  const { useAuthStore } = await import("@/store/auth.store");
  const body = await authService.getCurrentUser();
  const userData = extractUserFromMeResponse(body as MeResponseBody);
  if (!userData?.id) return;
  const previous = useAuthStore.getState().user;
  const next = mergeAuthUserFromMePayload(userData, previous);
  if (next) {
    useAuthStore.getState().setUser(next);
  }
};