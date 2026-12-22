import {
  ANAESTHESIA_TYPES,
  SURGERY_CATEGORIES,
  SURGERY_EQUIPMENT_CONDITIONS,
  SURGERY_STATUSES,
  SURGERY_TEAM_ROLES,
  SURGERY_TYPE_OPTIONS,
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

export const toSurgeryDateInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const toSurgeryTimeInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const toDateTimeLocalInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${toSurgeryDateInput(value)}T${toSurgeryTimeInput(value)}`;
};

export const fromDateTimeLocalInput = (value?: string) => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
};

export const createClientReferenceId = (prefix: string) =>
  `${prefix}-${crypto.randomUUID()}`;

export { SURGERY_STATUSES };
