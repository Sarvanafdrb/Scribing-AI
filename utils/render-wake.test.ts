import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  API_WAKING_RESPONSE,
  isRenderHibernateLimited,
} from "../lib/render-wake";

describe("Render hibernate detection", () => {
  it("detects Render hibernate-rate-limited 429 responses", () => {
    assert.equal(
      isRenderHibernateLimited(429, {
        "x-render-routing": "hibernate-rate-limited",
      }),
      true,
    );
  });

  it("detects API_WAKING proxy responses", () => {
    assert.equal(
      isRenderHibernateLimited(503, {}, API_WAKING_RESPONSE),
      true,
    );
  });

  it("does not treat application login 429s as a wake failure", () => {
    assert.equal(
      isRenderHibernateLimited(
        429,
        { "ratelimit-limit": "10" },
        { success: false, message: "Too many login attempts." },
      ),
      false,
    );
  });
});
