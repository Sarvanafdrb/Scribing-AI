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
  canMutateSurgeryDocumentation,
  canMutateSurgeryExecution,
  createClientReferenceId,
  formatSurgeryDurationMinutes,
  getMissingSurgeryDocumentationFields,
  hasInvalidSurgeryVitalInput,
  hasSurgeryVitalValue,
  isActualEndAfterStart,
  isDoctorCapableSurgeryUser,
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
  it("formats schedule inputs from ISO timestamps in the default org timezone", () => {
    const iso = "2026-12-20T03:30:00.000Z";
    assert.equal(toSurgeryDateInput(iso), "2026-12-20");
    assert.equal(toSurgeryTimeInput(iso), "09:00");
  });

  it("creates unique client reference ids", () => {
    const first = createClientReferenceId("surg");
    const second = createClientReferenceId("surg");
    assert.notEqual(first, second);
    assert.ok(first.startsWith("surg-"));
  });
});

describe("surgery execution utils", () => {
  it("formats calculated surgery duration", () => {
    assert.equal(formatSurgeryDurationMinutes(null), "—");
    assert.equal(formatSurgeryDurationMinutes(45), "45 min");
    assert.equal(formatSurgeryDurationMinutes(90), "1 hr 30 min");
    assert.equal(formatSurgeryDurationMinutes(120), "2 hr");
  });

  it("requires actual end time to be later than start time", () => {
    assert.equal(
      isActualEndAfterStart(
        "2026-12-20T09:00:00.000Z",
        "2026-12-20T10:00:00.000Z",
      ),
      true,
    );
    assert.equal(
      isActualEndAfterStart(
        "2026-12-20T10:00:00.000Z",
        "2026-12-20T09:00:00.000Z",
      ),
      false,
    );
  });

  it("requires at least one vital value before saving a reading", () => {
    assert.equal(hasSurgeryVitalValue({}), false);
    assert.equal(hasSurgeryVitalValue({ heartRate: "78" }), true);
    assert.equal(hasSurgeryVitalValue({ respiratoryRate: "16" }), true);
    assert.equal(hasSurgeryVitalValue({ heartRate: "abc" }), false);
    assert.equal(hasInvalidSurgeryVitalInput({ heartRate: "abc" }), true);
    assert.equal(hasInvalidSurgeryVitalInput({ heartRate: "78" }), false);
  });

  it("locks execution edits for finalized and cancelled surgeries", () => {
    assert.equal(canMutateSurgeryExecution("scheduled"), false);
    assert.equal(canMutateSurgeryExecution("ready_for_surgery"), false);
    assert.equal(canMutateSurgeryExecution("in_progress"), true);
    assert.equal(canMutateSurgeryExecution("finalized"), false);
    assert.equal(canMutateSurgeryExecution("cancelled"), false);
  });
});

describe("surgery documentation utils", () => {
  it("lists missing required documentation fields", () => {
    const missing = getMissingSurgeryDocumentationFields({
      preOperativeDiagnosis: "Cholelithiasis",
      procedurePerformed: "Laparoscopic cholecystectomy",
    });
    assert.equal(missing.includes("Post-operative diagnosis"), true);
    assert.equal(missing.includes("Case summary"), true);
    assert.equal(missing.includes("Pre-operative diagnosis"), false);
  });

  it("allows doctors and the primary surgeon to confirm documentation", () => {
    assert.equal(
      isDoctorCapableSurgeryUser({ roleName: "doctor" }),
      true,
    );
    assert.equal(
      isDoctorCapableSurgeryUser({
        roleName: "admin",
        currentUserId: "abc",
        primarySurgeonId: "abc",
      }),
      true,
    );
    assert.equal(
      isDoctorCapableSurgeryUser({
        roleName: "admin",
        currentUserId: "admin-1",
        primarySurgeonId: "surgeon-1",
      }),
      false,
    );
  });

  it("locks documentation edits for finalized and cancelled surgeries", () => {
    assert.equal(canMutateSurgeryDocumentation("completed_pending_documentation"), true);
    assert.equal(canMutateSurgeryDocumentation("finalized"), false);
    assert.equal(canMutateSurgeryDocumentation("cancelled"), false);
  });
});
