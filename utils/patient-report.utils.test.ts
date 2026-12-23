import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PATIENT_MEDICAL_REPORT_CATEGORIES } from "../types/patient.types";
import {
  canPreviewPatientReport,
  filterPatientReportsByCategory,
  getPatientReportCategoryLabel,
  isDicomPatientReport,
  isImagePatientReport,
  isPdfPatientReport,
  validatePatientReportFile,
} from "./patient-report.utils";

describe("patient report doctor workspace helpers", () => {
  it("exposes every historical report category label", () => {
    assert.deepEqual(
      PATIENT_MEDICAL_REPORT_CATEGORIES.map((item) => item.label),
      [
        "X-Ray",
        "CT Scan",
        "MRI",
        "Ultrasound",
        "Angio",
        "ECG",
        "Blood Test",
        "Laboratory Report",
        "Prescription",
        "Discharge Summary",
        "Medical Certificate",
        "Other",
      ],
    );
    assert.equal(getPatientReportCategoryLabel("discharge-summary"), "Discharge Summary");
    assert.equal(getPatientReportCategoryLabel("x-ray"), "X-Ray");
  });

  it("detects previewable PDF and image reports", () => {
    assert.equal(isPdfPatientReport("scan.pdf", "application/pdf"), true);
    assert.equal(isImagePatientReport("xray.png", "image/png"), true);
    assert.equal(canPreviewPatientReport("mri.jpeg"), true);
    assert.equal(canPreviewPatientReport("notes.txt", "text/plain"), false);
    assert.equal(canPreviewPatientReport("summary.docx"), false);
    assert.equal(isDicomPatientReport("angio.dcm"), true);
    assert.equal(canPreviewPatientReport("angio.dcm", "application/dicom"), false);
  });

  it("accepts DICOM and common image files for historical uploads", () => {
    assert.equal(
      validatePatientReportFile({ name: "angio.dcm", size: 2048 } as File),
      null,
    );
    assert.equal(
      validatePatientReportFile({ name: "wrist.jpg", size: 2048 } as File),
      null,
    );
    assert.match(
      String(
        validatePatientReportFile({ name: "malware.exe", size: 2048 } as File),
      ),
      /Unsupported file type/,
    );
  });

  it("filters reports by the selected patient category", () => {
    const reports = [
      { id: "1", category: "mri", fileName: "a.pdf" },
      { id: "2", category: "blood-test", fileName: "b.pdf" },
      { id: "3", category: "mri", fileName: "c.png" },
    ];

    assert.equal(filterPatientReportsByCategory(reports, "all").length, 3);
    assert.deepEqual(
      filterPatientReportsByCategory(reports, "mri").map((item) => item.id),
      ["1", "3"],
    );
    assert.equal(filterPatientReportsByCategory(reports, "ecg").length, 0);
  });
});
