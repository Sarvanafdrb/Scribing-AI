import {
  ANAESTHESIA_TYPES,
  SURGERY_CATEGORIES,
  SURGERY_STATUSES,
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

export { SURGERY_STATUSES };
