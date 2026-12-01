// hooks/useAuthValidation.ts
import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth.store";
import { authService } from "@/services/auth.service";
import {
  extractUserFromMeResponse,
  mergeAuthUserFromMePayload,
} from "@/services/auth-profile.utils";

export const useAuthValidation = () => {
  const { token, setUser, logout, _hasHydrated, isLoading } = useAuthStore();
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    if (!_hasHydrated) return;

    const validateAuth = async () => {
      if (!token) {
        setIsValidating(false);
        return;
      }

      try {
        const response = await authService.getCurrentUser();
        const userData = extractUserFromMeResponse(response);

        if (!userData?.id) {
          throw new Error("Invalid user response structure");
        }

        const merged = mergeAuthUserFromMePayload(
          userData,
          useAuthStore.getState().user,
        );
        if (merged) {
          setUser(merged);
        }
      } catch (error: any) {
        const status = error?.response?.status;
        const isNetworkError =
          error?.code === "ERR_NETWORK" || !error?.response;
        const isTransientError =
          isNetworkError || status === 503 || status === 502 || status === 504;

        if (isTransientError) {
          console.warn(
            "⚠️ Auth validation skipped: API not reachable.",
            error?.message,
          );
        } else {
          console.error("❌ Auth validation failed:", error?.message);
        }

        if (
          status === 401 ||
          status === 403 ||
          error?.message === "Invalid token"
        ) {
          logout();
        }
      } finally {
        setIsValidating(false);
      }
    };

    validateAuth();
  }, [_hasHydrated, token, setUser, logout]);

  return { isValidating: isValidating || isLoading };
};
