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
