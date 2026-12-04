import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveOperationalHomePath } from "./authRedirect";

describe("authRedirect IP nursing", () => {
  it("routes nurses with IP_NURSING_VIEW to ip-nursing before patients", () => {
    const path = resolveOperationalHomePath(
      ["IP_NURSING_VIEW", "PATIENT_VIEW", "SESSION_VIEW"],
      false,
      { includeDoctorWorkspace: false },
    );
    assert.equal(path, "/ip-nursing");
  });

  it("keeps patients home when IP nursing view is absent", () => {
    const path = resolveOperationalHomePath(
      ["PATIENT_VIEW", "SESSION_VIEW"],
      false,
      { includeDoctorWorkspace: false },
    );
    assert.equal(path, "/patients");
  });
});