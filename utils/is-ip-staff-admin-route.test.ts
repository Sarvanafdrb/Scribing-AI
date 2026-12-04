import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isIpStaffAdminRoute } from "./is-ip-staff-admin-route";

describe("isIpStaffAdminRoute", () => {
  it("allows clinical staff IP admin surfaces", () => {
    for (const path of [
      "/ip-billing",
      "/ip-billing/encounters/abc",
      "/ip-catalog",
      "/ip-rounds",
      "/ip-pharmacy",
      "/ip-pharmacy/encounters/abc",
      "/ip-census",
      "/ip-nursing",
      "/ip-nursing/encounters/abc",
      "/ip-nursing/encounters/abc/mar",
    ]) {
      assert.equal(isIpStaffAdminRoute(path), true, path);
    }
  });

  it("denies unrelated admin paths for doctor home escape hatch", () => {
    assert.equal(isIpStaffAdminRoute("/patients"), false);
    assert.equal(isIpStaffAdminRoute("/sessions"), false);
  });
});