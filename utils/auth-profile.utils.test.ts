import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractUserFromMeResponse,
  mergeAuthUserFromMePayload,
} from "../services/auth-profile.utils";

describe("auth-profile.utils", () => {
  it("extracts user from successResponse body", () => {
    const user = extractUserFromMeResponse({
      success: true,
      message: "ok",
      data: {
        id: "u1",
        firstName: "A",
        lastName: "B",
        email: "a@b.com",
        permissions: ["IP_ADMISSION_VIEW"],
      },
    } as never);
    assert.equal(user?.id, "u1");
    assert.deepEqual(user?.permissions, ["IP_ADMISSION_VIEW"]);
  });

  it("preserves prior permissions when /me omits permissions array", () => {
    const merged = mergeAuthUserFromMePayload(
      {
        id: "u1",
        firstName: "A",
        lastName: "B",
        email: "a@b.com",
      },
      {
        id: "u1",
        firstName: "A",
        lastName: "B",
        email: "a@b.com",
        permissions: ["IP_MEDICINE_VIEW"],
      },
    );
    assert.ok(merged);
    assert.deepEqual(merged.permissions, ["IP_MEDICINE_VIEW"]);
  });
});