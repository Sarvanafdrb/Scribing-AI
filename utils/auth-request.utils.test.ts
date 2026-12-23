import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isPublicAuthRequest,
  shouldRetryUnauthorizedRequest,
} from "../lib/auth-request.utils";

const API_BASE_URL = "/api/backend";

describe("auth request retry rules", () => {
  it("treats login as a public auth request", () => {
    assert.equal(isPublicAuthRequest("/auth/login", API_BASE_URL), true);
    assert.equal(
      isPublicAuthRequest("/api/backend/auth/login", API_BASE_URL),
      true,
    );
  });

  it("does not retry login or refresh after 401", () => {
    assert.equal(
      shouldRetryUnauthorizedRequest("/auth/login", API_BASE_URL, false),
      false,
    );
    assert.equal(
      shouldRetryUnauthorizedRequest("/auth/refresh-token", API_BASE_URL, false),
      false,
    );
  });

  it("retries a protected request once after 401", () => {
    assert.equal(
      shouldRetryUnauthorizedRequest("/auth/me", API_BASE_URL, false),
      true,
    );
    assert.equal(
      shouldRetryUnauthorizedRequest("/auth/me", API_BASE_URL, true),
      false,
    );
  });
});
