import {
  ANAESTHESIA_TYPES,
  SURGERY_CATEGORIES,
  SURGERY_EQUIPMENT_CONDITIONS,
  SURGERY_STATUSES,
  SURGERY_ATTACHMENT_CATEGORIES,
  SURGERY_TEAM_ROLES,
  SURGERY_TYPE_OPTIONS,
  type SurgeryDocumentation,
  type SurgeryStatus,
} from "@/types/surgery.types";

export const SURGERY_STATUS_LABELS: Record<SurgeryStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  ready_for_surgery: "Ready for Surgery",
  in_progress: "In Progress",
  completed_pending_documentation: "Completed – Pending Documentation",
  pending_doctor_approval: "Pending Doctor Approval",
  finalized: "Finalized",
  cancelled: "Cancelled",
};

export const SURGERY_CATEGORY_LABELS: Record<
  (typeof SURGERY_CATEGORIES)[number],
  string
> = {
  major: "Major",
  minor: "Minor",
  emergency: "Emergency",
};

export const SURGERY_TYPE_LABELS: Record<
  (typeof SURGERY_TYPE_OPTIONS)[number],
  string
> = {
  general: "General",
  orthopedic: "Orthopedic",
  cardiac: "Cardiac",
  neurosurgery: "Neurosurgery",
  gynaecology: "Gynaecology",
  ent: "ENT",
  urology: "Urology",
  ophthalmology: "Ophthalmology",
  plastic: "Plastic",
  pediatric: "Pediatric",
  oncology: "Oncology",
  other: "Other",
};

export const ANAESTHESIA_TYPE_LABELS: Record<
  (typeof ANAESTHESIA_TYPES)[number],
  string
> = {
  general: "General",
  spinal: "Spinal",
  epidural: "Epidural",
  regional: "Regional",
  local: "Local",
  sedation: "Sedation",
  combined: "Combined",
  other: "Other",
};

export const formatSurgeryDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatSurgeryTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatSurgeryDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const SURGERY_TEAM_ROLE_LABELS: Record<
  (typeof SURGERY_TEAM_ROLES)[number],
  string
> = {
  primary_surgeon: "Primary Surgeon",
  assistant_surgeon: "Assistant Surgeon",
  anaesthesiologist: "Anaesthesiologist",
  anaesthesia_assistant: "Anaesthesia Assistant",
  scrub_nurse: "Scrub Nurse",
  circulating_nurse: "Circulating Nurse",
  ot_technician: "OT Technician",
  other: "Other Supporting Staff",
};

export const SURGERY_EQUIPMENT_CONDITION_LABELS: Record<
  (typeof SURGERY_EQUIPMENT_CONDITIONS)[number],
  string
> = {
  good: "Good",
  fair: "Fair",
  needs_attention: "Needs attention",
  damaged: "Damaged",
  other: "Other",
};

const pad = (value: number) => String(value).padStart(2, "0");

export const DEFAULT_SURGERY_TIME_ZONE = "Asia/Kolkata";

const zonedParts = (value: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(value);
  const read = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour") === "24" ? "00" : read("hour"),
    minute: read("minute"),
  };
};

export const toSurgeryDateInput = (
  value?: string | null,
  timeZone = DEFAULT_SURGERY_TIME_ZONE,
) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = zonedParts(date, timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
};

export const toSurgeryTimeInput = (
  value?: string | null,
  timeZone = DEFAULT_SURGERY_TIME_ZONE,
) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = zonedParts(date, timeZone);
  return `${parts.hour.padStart(2, "0")}:${parts.minute.padStart(2, "0")}`;
};

export const isOvernightSurgeryWindow = (startTime: string, endTime: string) =>
  Boolean(startTime && endTime && endTime < startTime);

export const toDateTimeLocalInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const fromDateTimeLocalInput = (value?: string) => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
};

export const createClientReferenceId = (prefix: string) =>
  `${prefix}-${crypto.randomUUID()}`;

export const formatSurgeryDurationMinutes = (minutes?: number | null) => {
  if (minutes == null || Number.isNaN(minutes)) return "—";
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours <= 0) return `${mins} min`;
  if (mins === 0) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
};

export const isActualEndAfterStart = (
  start?: string | null,
  end?: string | null,
) => {
  if (!start || !end) return true;
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  return endMs > startMs;
};

const isFiniteVitalInput = (value?: string) => {
  if (!value?.trim()) return false;
  return Number.isFinite(Number(value));
};

export const hasInvalidSurgeryVitalInput = (input: {
  temperature?: string;
  systolic?: string;
  diastolic?: string;
  heartRate?: string;
  spo2?: string;
  weight?: string;
  respiratoryRate?: string;
}) =>
  [
    input.temperature,
    input.systolic,
    input.diastolic,
    input.heartRate,
    input.spo2,
    input.weight,
    input.respiratoryRate,
  ].some((value) => Boolean(value?.trim()) && !isFiniteVitalInput(value));

export const hasSurgeryVitalValue = (input: {
  temperature?: string;
  systolic?: string;
  diastolic?: string;
  heartRate?: string;
  spo2?: string;
  weight?: string;
  respiratoryRate?: string;
}) =>
  Boolean(
    isFiniteVitalInput(input.temperature) ||
      isFiniteVitalInput(input.systolic) ||
      isFiniteVitalInput(input.diastolic) ||
      isFiniteVitalInput(input.heartRate) ||
      isFiniteVitalInput(input.spo2) ||
      isFiniteVitalInput(input.weight) ||
      isFiniteVitalInput(input.respiratoryRate),
  );

export const canMutateSurgeryExecution = (status: SurgeryStatus) =>
  status === "in_progress" ||
  status === "completed_pending_documentation" ||
  status === "pending_doctor_approval";

export const canMutateSurgeryDocumentation = (status: SurgeryStatus) =>
  status !== "finalized" && status !== "cancelled";

export const SURGERY_ATTACHMENT_CATEGORY_LABELS: Record<
  (typeof SURGERY_ATTACHMENT_CATEGORIES)[number],
  string
> = {
  operative_notes: "Operative notes",
  anaesthesia_records: "Anaesthesia records",
  consent_forms: "Consent forms",
  investigation_reports: "Investigation reports",
  imaging_reports: "Imaging reports",
  post_operative_reports: "Post-operative reports",
  other: "Other documents",
};

export const SURGERY_DOCUMENTATION_REQUIRED_FIELDS: Array<{
  key: keyof SurgeryDocumentation;
  label: string;
}> = [
  { key: "preOperativeDiagnosis", label: "Pre-operative diagnosis" },
  { key: "postOperativeDiagnosis", label: "Post-operative diagnosis" },
  { key: "procedurePerformed", label: "Surgery/procedure performed" },
  { key: "indicationForSurgery", label: "Indication for surgery" },
  { key: "operativeFindings", label: "Operative findings" },
  { key: "procedureDescription", label: "Procedure description" },
  { key: "anaesthesiaDetails", label: "Anaesthesia details" },
  { key: "surgeonAndTeamDetails", label: "Surgeon and supporting team details" },
  { key: "postOperativeCondition", label: "Post-operative condition" },
  { key: "postOperativeInstructions", label: "Post-operative instructions" },
  { key: "caseSummary", label: "Case summary" },
];

export const getMissingSurgeryDocumentationFields = (
  documentation: Partial<SurgeryDocumentation>,
) =>
  SURGERY_DOCUMENTATION_REQUIRED_FIELDS.filter((field) => {
    const value = documentation[field.key];
    return typeof value !== "string" || !value.trim();
  }).map((field) => field.label);

export const isDoctorCapableSurgeryUser = (input: {
  isSuperAdmin?: boolean;
  roleName?: string | null;
  currentUserId?: string;
  primarySurgeonId?: string;
}) => {
  if (input.isSuperAdmin) return true;
  if ((input.roleName || "").trim().toLowerCase() === "doctor") return true;
  return Boolean(
    input.currentUserId &&
      input.primarySurgeonId &&
      input.currentUserId === input.primarySurgeonId,
  );
};

export { SURGERY_STATUSES };
