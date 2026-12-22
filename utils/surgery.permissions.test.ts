import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canCreateSurgery,
  canEditSurgery,
  canViewSurgery,
  hasPermissionCode,
  SURGERY_CREATE,
  SURGERY_EDIT,
  SURGERY_VIEW,
} from "../constants/permissions";
import { resolveRouteAccess } from "./routePermissions";
import {
  createClientReferenceId,
  toSurgeryDateInput,
  toSurgeryTimeInput,
} from "./surgery.utils";

describe("surgery frontend permissions", () => {
  it("matches backend SURGERY_* permission names", () => {
    assert.equal(SURGERY_VIEW, "SURGERY_VIEW");
    assert.equal(SURGERY_CREATE, "SURGERY_CREATE");
    assert.equal(SURGERY_EDIT, "SURGERY_EDIT");
    assert.equal(hasPermissionCode(["SURGERY_VIEW"], SURGERY_VIEW), true);
    assert.equal(canViewSurgery(["SURGERY_VIEW"]), true);
    assert.equal(canCreateSurgery(["SURGERY_VIEW"]), false);
    assert.equal(canEditSurgery(["SURGERY_EDIT"]), true);
  });

  it("protects doctor surgery routes with SURGERY_VIEW", () => {
    const allowed = resolveRouteAccess("/doctor/surgery/new", {
      permissions: ["SURGERY_VIEW"],
    } as never);
    const denied = resolveRouteAccess("/doctor/surgery/abc", {
      permissions: ["PATIENT_VIEW"],
    } as never);
    assert.equal(allowed.allowed, true);
    assert.equal(denied.allowed, false);
  });
});

describe("surgery utils", () => {
  it("formats schedule inputs from ISO timestamps", () => {
    const iso = "2026-12-20T09:30:00.000Z";
    assert.match(toSurgeryDateInput(iso), /^\d{4}-\d{2}-\d{2}$/);
    assert.match(toSurgeryTimeInput(iso), /^\d{2}:\d{2}$/);
  });

  it("creates unique client reference ids", () => {
    const first = createClientReferenceId("surg");
    const second = createClientReferenceId("surg");
    assert.notEqual(first, second);
    assert.ok(first.startsWith("surg-"));
  });
});
