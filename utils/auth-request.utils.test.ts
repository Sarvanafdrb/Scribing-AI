import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getRateLimitRetrySeconds,
  isPublicAuthRequest,
  shouldRetryApiWakingRequest,
  shouldRetryRateLimitedRequest,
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

  it("does not retry 429 responses", () => {
    assert.equal(shouldRetryRateLimitedRequest(), false);
  });

  it("retries Render wake refusals a limited number of times", () => {
    assert.equal(shouldRetryApiWakingRequest(0), true);
    assert.equal(shouldRetryApiWakingRequest(7), true);
    assert.equal(shouldRetryApiWakingRequest(8), false);
  });

  it("reads retry delay from rate-limit headers", () => {
    assert.equal(
      getRateLimitRetrySeconds({ "ratelimit-reset": "90" }),
      90,
    );
    assert.equal(getRateLimitRetrySeconds({ "retry-after": "12" }), 12);
    assert.equal(getRateLimitRetrySeconds({}), 0);
  });
});
