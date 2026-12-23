export type PatientGender = "male" | "female" | "other" | "unknown";

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const PATIENT_MEDICAL_REPORT_CATEGORIES = [
  { value: "x-ray", label: "X-Ray" },
  { value: "ct-scan", label: "CT Scan" },
  { value: "mri", label: "MRI" },
  { value: "ultrasound", label: "Ultrasound" },
  { value: "angio", label: "Angio" },
  { value: "ecg", label: "ECG" },
  { value: "blood-test", label: "Blood Test" },
  { value: "laboratory-report", label: "Laboratory Report" },
  { value: "prescription", label: "Prescription" },
  { value: "discharge-summary", label: "Discharge Summary" },
  { value: "medical-certificate", label: "Medical Certificate" },
  { value: "other", label: "Other" },
] as const;

export type PatientMedicalReportCategory =
  (typeof PATIENT_MEDICAL_REPORT_CATEGORIES)[number]["value"];

export interface PatientMedicalReport {
  id?: string;
  category: PatientMedicalReportCategory;
  fileName: string;
  mimeType?: string;
  fileSize?: number;
  description?: string;
  uploadedAt?: string;
}

export interface PatientMedicalReportUpload {
  category: PatientMedicalReportCategory;
  file: File;
  description?: string;
}

export interface PatientOrganization {
  _id?: string;
  id?: string;
  name?: string;
  organizationCode?: string;
}

export interface Patient {
  _id?: string;
  id?: string;
  patientCode: string;
  firstName: string;
  lastName: string;
  gender: PatientGender;
  dateOfBirth?: string;
  age?: number;
  phoneNumber: string;
  email?: string;
  address?: string;
  allergies?: string[];
  medications?: string[];
  previousMedicalReports?: PatientMedicalReport[];
  bloodGroup?: BloodGroup;
  organizationId: string | PatientOrganization;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePatientData {
  firstName: string;
  lastName: string;
  gender: PatientGender;
  dateOfBirth?: string;
  age?: number;
  phoneNumber: string;
  email?: string;
  address?: string;
  allergies?: string[];
  medications?: string[];
  previousMedicalReports?: PatientMedicalReportUpload[];
  bloodGroup?: BloodGroup;
  organizationId: string;
}

export interface UpdatePatientData {
  firstName?: string;
  lastName?: string;
  gender?: PatientGender;
  dateOfBirth?: string;
  age?: number;
  phoneNumber?: string;
  email?: string;
  address?: string;
  allergies?: string[];
  medications?: string[];
  bloodGroup?: BloodGroup | "";
  isActive?: boolean;
}
