// services/api.ts
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/store/auth.store";
import { useWorkspaceStore } from "@/store/workspace.store";
import { tokenService } from "@/services/token.service";
import {
  isPublicAuthRequest as isPublicAuthRequestForBase,
  shouldRetryApiWakingRequest,
  shouldRetryRateLimitedRequest,
  shouldRetryUnauthorizedRequest,
} from "@/lib/auth-request.utils";
import { isRenderHibernateLimited } from "@/lib/render-wake";
import { wakeApiIfNeeded } from "@/lib/wake-api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "/api/backend";

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _wakeRetryCount?: number;
};

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const isPublicAuthRequest = (url?: string) =>
  isPublicAuthRequestForBase(url, API_BASE_URL);

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  // Auth uses Bearer tokens in Authorization — do not rely on large cookies.
  withCredentials: false,
});

// Request interceptor — only attach Authorization (+ optional workspace id).
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    const workspaceId = useWorkspaceStore.getState().selectedWorkspace?.id;

    // Start from a clean header set for auth-sensitive fields.
    if (config.headers) {
      delete config.headers.Cookie;
      delete config.headers.cookie;
      delete config.headers["X-User"];
      delete config.headers["X-User-Data"];
      delete config.headers["X-Organization"];
    }

    if (token && !isPublicAuthRequest(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (config.headers) {
      delete config.headers.Authorization;
    }

    // Let the browser set multipart boundary — a bare Content-Type breaks multer.
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    // "all" means platform-wide — do not send a workspace header.
    if (workspaceId && workspaceId !== "all") {
      config.headers["X-Workspace-Id"] = workspaceId;
    } else if (config.headers) {
      delete config.headers["X-Workspace-Id"];
    }

    return config;
  },
  (error) => Promise.reject(error),
);

const forceLogoutToLogin = () => {
  useAuthStore.getState().logout();

  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
};

// Response interceptor — single-flight refresh via tokenService, then retry.
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (
      originalRequest &&
      isRenderHibernateLimited(
        error.response?.status || 0,
        error.response?.headers as Record<string, unknown> | undefined,
        error.response?.data,
      )
    ) {
      const retryCount = originalRequest._wakeRetryCount || 0;
      if (shouldRetryApiWakingRequest(retryCount)) {
        originalRequest._wakeRetryCount = retryCount + 1;
        await wakeApiIfNeeded();
        await wait(Math.min(2000 * originalRequest._wakeRetryCount, 8000));
        return api(originalRequest);
      }
    }

    if (error.response?.status === 429) {
      if (!shouldRetryRateLimitedRequest()) {
        return Promise.reject(error);
      }
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      if (
        !shouldRetryUnauthorizedRequest(
          originalRequest.url,
          API_BASE_URL,
          Boolean(originalRequest._retry),
        )
      ) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        const accessToken = await tokenService.refreshAccessToken();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // If another request refreshed successfully, retry with the latest token.
        const latestToken = useAuthStore.getState().token;
        if (latestToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${latestToken}`;
          try {
            return await api(originalRequest);
          } catch {
            // fall through to logout
          }
        }

        forceLogoutToLogin();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
