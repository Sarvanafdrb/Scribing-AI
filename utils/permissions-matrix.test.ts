import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PERMISSION_ACTIONS, PERMISSION_MODULES } from "../constants/permissions";
import { buildPermissionMatrixRows } from "../constants/permission-matrix-display";

const codeFor = (prefix: string, suffix: string) => `${prefix}_${suffix}`;

describe("permission matrix IP modules", () => {
  it("includes IP catalog (admission) and IP pharmacy (medicine) modules with full CRUD codes", () => {
    const admission = PERMISSION_MODULES.find((m) => m.id === "ip_admission");
    const medicine = PERMISSION_MODULES.find((m) => m.id === "ip_medicine");
    assert.ok(admission, "ip_admission module");
    assert.ok(medicine, "ip_medicine module");

    const admissionCodes = PERMISSION_ACTIONS.map((action) =>
      codeFor(admission!.prefix, action.suffix),
    );
    const medicineCodes = PERMISSION_ACTIONS.map((action) =>
      codeFor(medicine!.prefix, action.suffix),
    );

    assert.ok(admissionCodes.includes("IP_ADMISSION_VIEW"));
    assert.ok(admissionCodes.includes("IP_ADMISSION_EDIT"));
    assert.ok(medicineCodes.includes("IP_MEDICINE_VIEW"));
    assert.ok(medicineCodes.includes("IP_MEDICINE_EDIT"));
    assert.ok(medicineCodes.includes("IP_MEDICINE_CREATE"));
  });

  it("lists inpatient pages as separate matrix rows without duplicate pharmacy stock lines", () => {
    const rows = buildPermissionMatrixRows();
    const labels = rows.map((r) => r.label);
    assert.ok(labels.includes("IP Billing"));
    assert.ok(labels.includes("IP Bed Catalog"));
    assert.ok(labels.includes("IP Rounds"));
    assert.ok(labels.includes("IP Pharmacy"));
    assert.ok(labels.includes("IP MAR"));
    assert.ok(labels.includes("Sessions"));
    assert.equal(
      labels.filter((l) => l === "IP Pharmacy").length,
      1,
      "single IP Pharmacy row",
    );
    assert.ok(
      !labels.some((l) => /IP Pharmacy inventory/i.test(l)),
      "no supplemental pharmacy stock rows",
    );
    assert.ok(
      !labels.includes("IP Admission Billing"),
      "combined module label hidden from matrix",
    );
    const historyIdx = labels.indexOf("History");
    const ipBillingIdx = labels.indexOf("IP Billing");
    assert.ok(historyIdx >= 0 && ipBillingIdx > historyIdx);
  });

  it("restores IP permissions from login /me payload into auth user", async () => {
    const { mergeAuthUserFromMePayload } = await import(
      "../services/auth-profile.utils"
    );
    const merged = mergeAuthUserFromMePayload(
      {
        id: "u1",
        firstName: "A",
        lastName: "B",
        email: "a@b.com",
        permissions: ["IP_ADMISSION_VIEW", "IP_MEDICINE_VIEW"],
      },
      null,
    );
    assert.deepEqual(merged?.permissions, [
      "IP_ADMISSION_VIEW",
      "IP_MEDICINE_VIEW",
    ]);
  });
});