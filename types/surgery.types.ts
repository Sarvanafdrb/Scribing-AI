export const SURGERY_STATUSES = [
  "draft",
  "scheduled",
  "ready_for_surgery",
  "in_progress",
  "completed_pending_documentation",
  "pending_doctor_approval",
  "finalized",
  "cancelled",
] as const;

export type SurgeryStatus = (typeof SURGERY_STATUSES)[number];

export const SURGERY_CATEGORIES = ["major", "minor", "emergency"] as const;
export type SurgeryCategory = (typeof SURGERY_CATEGORIES)[number];

export const ANAESTHESIA_TYPES = [
  "general",
  "spinal",
  "epidural",
  "regional",
  "local",
  "sedation",
  "combined",
  "other",
] as const;

export type AnaesthesiaType = (typeof ANAESTHESIA_TYPES)[number];

export const SURGERY_TYPE_OPTIONS = [
  "general",
  "orthopedic",
  "cardiac",
  "neurosurgery",
  "gynaecology",
  "ent",
  "urology",
  "ophthalmology",
  "plastic",
  "pediatric",
  "oncology",
  "other",
] as const;

export interface SurgeryStaffMember {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  userCode?: string;
  specialization?: string;
  designation?: string;
  department?: string;
  email?: string;
  roleName?: string;
}

export interface SurgeryIpAdmission {
  id: string;
  encounterCode: string;
  status: string;
  ward: string;
  bed: string;
  admittedAt?: string;
  reason?: string;
}

export interface SurgeryPatientSnapshot {
  patientCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  age?: number;
  gender: string;
}

export interface SurgeryAdmissionSnapshot {
  encounterCode: string;
  ward: string;
  bed: string;
  admittedAt?: string;
}

export interface Surgery {
  id: string;
  _id?: string;
  surgeryCode: string;
  organizationId: string;
  patientId: string;
  encounterId: string;
  patientSnapshot: SurgeryPatientSnapshot;
  admissionSnapshot: SurgeryAdmissionSnapshot;
  surgeryName: string;
  surgeryType: string;
  category: SurgeryCategory;
  scheduledStartAt: string;
  scheduledEndAt: string;
  operatingRoom: string;
  preOperativeDiagnosis: string;
  plannedProcedure: string;
  primarySurgeonId: string;
  anaesthesiologistId: string;
  primarySurgeon?: SurgeryStaffMember | null;
  anaesthesiologist?: SurgeryStaffMember | null;
  anaesthesiaType: AnaesthesiaType;
  status: SurgeryStatus;
  cancellationReason?: string;
  cancelledAt?: string | null;
  allowedNextStatuses: SurgeryStatus[];
  actualStartAt?: string | null;
  actualEndAt?: string | null;
  actualDurationMinutes?: number | null;
  bloodUnitsUsed?: number | null;
  complications?: string;
  executionNotes?: string;
  doctorApprovedBy?: string | null;
  doctorApprovedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SurgeryDashboardCounts {
  total: number;
  scheduled: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  emergency: number;
}

export interface UpdateSurgeryData {
  surgeryName?: string;
  surgeryType?: string;
  category?: SurgeryCategory;
  surgeryDate?: string;
  startTime?: string;
  endTime?: string;
  operatingRoom?: string;
  preOperativeDiagnosis?: string;
  plannedProcedure?: string;
  primarySurgeonId?: string;
  anaesthesiologistId?: string;
  anaesthesiaType?: AnaesthesiaType;
}

export interface CreateSurgeryData {
  organizationId?: string;
  patientId: string;
  encounterId: string;
  surgeryName: string;
  surgeryType: string;
  category: SurgeryCategory;
  surgeryDate: string;
  startTime: string;
  endTime: string;
  operatingRoom: string;
  preOperativeDiagnosis: string;
  plannedProcedure: string;
  primarySurgeonId: string;
  anaesthesiologistId: string;
  anaesthesiaType: AnaesthesiaType;
}

export interface ListSurgeriesParams {
  organizationId?: string;
  search?: string;
  surgeonId?: string;
  surgeryType?: string;
  status?: SurgeryStatus;
  category?: SurgeryCategory;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface SurgeryListResponse {
  surgeries: Surgery[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const getSurgeryId = (surgery: Surgery | string | undefined | null) => {
  if (!surgery) return "";
  if (typeof surgery === "string") return surgery;
  return surgery.id || surgery._id || "";
};

export const SURGERY_TEAM_ROLES = [
  "primary_surgeon",
  "assistant_surgeon",
  "anaesthesiologist",
  "anaesthesia_assistant",
  "scrub_nurse",
  "circulating_nurse",
  "ot_technician",
  "other",
] as const;

export type SurgeryTeamRole = (typeof SURGERY_TEAM_ROLES)[number];

export const SURGERY_EQUIPMENT_CONDITIONS = [
  "good",
  "fair",
  "needs_attention",
  "damaged",
  "other",
] as const;

export type SurgeryEquipmentCondition =
  (typeof SURGERY_EQUIPMENT_CONDITIONS)[number];

export interface SurgeryTeamMember {
  id: string;
  surgeryId: string;
  userId: string;
  staff?: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    designation?: string;
    department?: string;
  } | null;
  role: SurgeryTeamRole;
  participationStartAt?: string | null;
  participationEndAt?: string | null;
  notes?: string;
  isActive: boolean;
  removedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SurgeryCatalogMedicine {
  id: string;
  name: string;
  genericName?: string;
  brandName?: string;
  form?: string;
  strength?: string;
  unitOfMeasure?: string;
}

export interface SurgeryCatalogBatch {
  id: string;
  batchNumber: string;
  expiryDate: string;
  availableQuantity: number;
  status: string;
}

export interface SurgeryConsumable {
  id: string;
  surgeryId: string;
  itemName: string;
  medicineId?: string | null;
  batchId?: string | null;
  batchNumber?: string;
  quantityIssued: number;
  quantityUsed: number;
  quantityReturned: number;
  unitOfMeasure: string;
  notes?: string;
  recordedBy?: string;
  recordedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SurgeryConsumableEvent {
  id: string;
  consumableId: string;
  action: "added" | "issued" | "used" | "returned" | "updated";
  quantity: number;
  quantityIssuedAfter: number;
  quantityUsedAfter: number;
  quantityReturnedAfter: number;
  clientReferenceId: string;
  notes?: string;
  recordedBy?: string;
  createdAt?: string;
}

export interface SurgeryConsumablesResponse {
  items: SurgeryConsumable[];
  history: SurgeryConsumableEvent[];
}

export interface SurgeryEquipmentUsage {
  id: string;
  surgeryId: string;
  equipmentName: string;
  identificationNumber?: string;
  usageStartAt?: string | null;
  usageEndAt?: string | null;
  condition: SurgeryEquipmentCondition;
  notes?: string;
  recordedBy?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SurgeryVitals {
  temperature?: number | null;
  bloodPressure?: {
    systolic?: number | null;
    diastolic?: number | null;
  } | null;
  heartRate?: number | null;
  spo2?: number | null;
  weight?: number | null;
}

export interface SurgeryExecution {
  surgeryId: string;
  organizationId: string;
  patientId: string;
  encounterId: string;
  status: SurgeryStatus;
  actualStartAt?: string | null;
  actualEndAt?: string | null;
  actualDurationMinutes?: number | null;
  bloodUnitsUsed?: number | null;
  complications?: string;
  executionNotes?: string;
}

export interface UpdateSurgeryExecutionData {
  actualStartAt?: string | null;
  actualEndAt?: string | null;
  bloodUnitsUsed?: number | null;
  complications?: string;
  executionNotes?: string;
}

export interface SurgeryVitalReading {
  id: string;
  surgeryId: string;
  organizationId: string;
  patientId: string;
  encounterId: string;
  recordedAt: string;
  vitals: SurgeryVitals;
  respiratoryRate?: number | null;
  notes?: string;
  recordedBy?: {
    id: string;
    fullName: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveSurgeryVitalReadingData {
  recordedAt?: string | null;
  vitals?: SurgeryVitals | null;
  respiratoryRate?: number | null;
  notes?: string;
}

export const SURGERY_DOCUMENTATION_STATUSES = ["draft", "confirmed"] as const;
export type SurgeryDocumentationStatus =
  (typeof SURGERY_DOCUMENTATION_STATUSES)[number];

export interface SurgeryAuditActor {
  id: string;
  name: string;
}

export interface SurgeryDocumentation {
  id: string | null;
  organizationId: string;
  surgeryId: string;
  patientId: string;
  encounterId: string;
  surgeryStatus: SurgeryStatus;
  persisted: boolean;
  documentationStatus: SurgeryDocumentationStatus;
  preOperativeDiagnosis: string;
  postOperativeDiagnosis: string;
  procedurePerformed: string;
  indicationForSurgery: string;
  operativeFindings: string;
  procedureDescription: string;
  anaesthesiaDetails: string;
  surgeonAndTeamDetails: string;
  materialsAndEquipmentUsed: string;
  bloodUnitsUsed?: number | null;
  complications: string;
  postOperativeCondition: string;
  postOperativeInstructions: string;
  additionalClinicalNotes: string;
  caseSummary: string;
  confirmedBy?: SurgeryAuditActor | null;
  confirmedAt?: string | null;
  createdBy?: SurgeryAuditActor | null;
  updatedBy?: SurgeryAuditActor | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  doctorApprovedBy?: string | null;
  doctorApprovedAt?: string | null;
}

export interface UpdateSurgeryDocumentationData {
  preOperativeDiagnosis?: string;
  postOperativeDiagnosis?: string;
  procedurePerformed?: string;
  indicationForSurgery?: string;
  operativeFindings?: string;
  procedureDescription?: string;
  anaesthesiaDetails?: string;
  surgeonAndTeamDetails?: string;
  materialsAndEquipmentUsed?: string;
  bloodUnitsUsed?: number | null;
  complications?: string;
  postOperativeCondition?: string;
  postOperativeInstructions?: string;
  additionalClinicalNotes?: string;
  caseSummary?: string;
}

export const SURGERY_ATTACHMENT_CATEGORIES = [
  "operative_notes",
  "anaesthesia_records",
  "consent_forms",
  "investigation_reports",
  "imaging_reports",
  "post_operative_reports",
  "other",
] as const;

export type SurgeryAttachmentCategory =
  (typeof SURGERY_ATTACHMENT_CATEGORIES)[number];

export interface SurgeryAttachment {
  id: string;
  organizationId: string;
  surgeryId: string;
  patientId: string;
  encounterId: string;
  category: SurgeryAttachmentCategory;
  fileName: string;
  mimeType: string;
  fileSize: number;
  description?: string;
  uploadedBy?: SurgeryAuditActor | null;
  uploadedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}
