export const PERMISSION_ACTIONS = [
  { id: "view", label: "View", suffix: "VIEW", legacyAction: "read" },
  { id: "create", label: "Create", suffix: "CREATE", legacyAction: "create" },
  { id: "edit", label: "Edit", suffix: "EDIT", legacyAction: "update" },
  { id: "delete", label: "Delete", suffix: "DELETE", legacyAction: "delete" },
] as const;

export const PERMISSION_MODULES = [
  { id: "organizations", label: "Organizations", prefix: "ORGANIZATION", legacySlug: "org" },
  { id: "users", label: "Users", prefix: "USER", legacySlug: "user" },
  { id: "roles", label: "Roles", prefix: "ROLE", legacySlug: "role" },
  { id: "permissions", label: "Permissions", prefix: "PERMISSION", legacySlug: "permission" },
  { id: "departments", label: "Departments", prefix: "DEPARTMENT", legacySlug: "department" },
  { id: "patients", label: "Patients", prefix: "PATIENT", legacySlug: "patient" },
  { id: "medicines", label: "Medicines", prefix: "MEDICINE", legacySlug: "medicine" },
  { id: "sessions", label: "Sessions", prefix: "SESSION", legacySlug: "session" },
  { id: "appointments", label: "Appointments", prefix: "APPOINTMENT", legacySlug: "appointment" },
  { id: "reports", label: "Reports", prefix: "REPORT", legacySlug: "report" },
  { id: "settings", label: "Settings", prefix: "SETTINGS", legacySlug: "settings" },
  { id: "recording", label: "Recording", prefix: "RECORDING", legacySlug: "recording" },
  { id: "transcript", label: "Transcript", prefix: "TRANSCRIPT", legacySlug: "transcript" },
  { id: "ai_notes", label: "AI Notes", prefix: "AI_NOTES", legacySlug: "ai_notes" },
  { id: "history", label: "History", prefix: "HISTORY", legacySlug: "history" },
  {
    id: "ip_medicine",
    label: "IP Medicine Billing",
    prefix: "IP_MEDICINE",
    legacySlug: "ip_medicine",
  },
  {
    id: "ip_admission",
    label: "IP Admission Billing",
    prefix: "IP_ADMISSION",
    legacySlug: "ip_admission",
  },
  {
    id: "ip_nursing",
    label: "IP Nursing",
    prefix: "IP_NURSING",
    legacySlug: "ip_nursing",
  },
  {
    id: "ip_mar",
    label: "IP Medication Administration (MAR)",
    prefix: "IP_MAR",
    legacySlug: "ip_mar",
  },
  {
    id: "sos",
    label: "SOS Emergency",
    prefix: "SOS",
    legacySlug: "sos",
  },
  {
    id: "availability",
    label: "Availability",
    prefix: "AVAILABILITY",
    legacySlug: "availability",
  },
  {
    id: "surgery",
    label: "Surgery",
    prefix: "SURGERY",
    legacySlug: "surgery",
  },
] as const;

export type PermissionActionId = (typeof PERMISSION_ACTIONS)[number]["id"];

const buildLegacyCode = (legacySlug: string, legacyAction: string) =>
  `${legacySlug}:${legacyAction}`;

const aliasEntries: Array<[string, string]> = PERMISSION_MODULES.flatMap((module) =>
  PERMISSION_ACTIONS.map((action) => {
    const code = `${module.prefix}_${action.suffix}`;
    const legacy = buildLegacyCode(module.legacySlug, action.legacyAction);
    return [
      [code, code],
      [legacy, code],
    ] as Array<[string, string]>;
  }).flat(),
);

aliasEntries.push(
  ["dashboard:read", "SETTINGS_VIEW"],
  ["report:read", "REPORT_VIEW"],
  ["ip_pharmacy:stock_view", "IP_PHARMACY_STOCK_VIEW"],
  ["ip_pharmacy:stock_receive", "IP_PHARMACY_STOCK_RECEIVE"],
  ["ip_pharmacy:stock_adjust", "IP_PHARMACY_STOCK_ADJUST"],
  ["ip_pharmacy:batch_manage", "IP_PHARMACY_BATCH_MANAGE"],
  ["ip_nursing:read", "IP_NURSING_VIEW"],
  ["ip_nursing:update", "IP_NURSING_EDIT"],
  ["ip_nursing:create", "IP_NURSING_CREATE"],
  ["ip_mar:read", "IP_MAR_VIEW"],
  ["ip_mar:update", "IP_MAR_EDIT"],
  ["ip_mar:create", "IP_MAR_CREATE"],
  ["ip_mar:administer", "IP_MAR_ADMINISTER"],
  ["ip_mar:cancel", "IP_MAR_CANCEL"],
);

export const PERMISSION_CODE_ALIASES = new Map<string, string>(aliasEntries);

export function normalizePermissionCode(code: string): string {
  return PERMISSION_CODE_ALIASES.get(code) || code;
}

export function hasPermissionCode(
  granted: string[],
  required: string,
): boolean {
  const normalizedRequired = normalizePermissionCode(required);
  return granted.some(
    (code) => normalizePermissionCode(code) === normalizedRequired,
  );
}

export const PERMISSION_VIEW = "PERMISSION_VIEW";
export const PERMISSION_EDIT = "PERMISSION_EDIT";
export const ROLE_VIEW = "ROLE_VIEW";
export const ROLE_CREATE = "ROLE_CREATE";
export const ROLE_EDIT = "ROLE_EDIT";
export const ROLE_DELETE = "ROLE_DELETE";

export const ORGANIZATION_VIEW = "ORGANIZATION_VIEW";
export const ORGANIZATION_CREATE = "ORGANIZATION_CREATE";
export const ORGANIZATION_EDIT = "ORGANIZATION_EDIT";
export const ORGANIZATION_DELETE = "ORGANIZATION_DELETE";

export const USER_VIEW = "USER_VIEW";
export const USER_CREATE = "USER_CREATE";
export const USER_EDIT = "USER_EDIT";
export const USER_DELETE = "USER_DELETE";

export const DEPARTMENT_VIEW = "DEPARTMENT_VIEW";
export const DEPARTMENT_CREATE = "DEPARTMENT_CREATE";
export const DEPARTMENT_EDIT = "DEPARTMENT_EDIT";
export const DEPARTMENT_DELETE = "DEPARTMENT_DELETE";

export const PATIENT_VIEW = "PATIENT_VIEW";
export const PATIENT_CREATE = "PATIENT_CREATE";
export const PATIENT_EDIT = "PATIENT_EDIT";
export const PATIENT_DELETE = "PATIENT_DELETE";

export const APPOINTMENT_VIEW = "APPOINTMENT_VIEW";
export const APPOINTMENT_CREATE = "APPOINTMENT_CREATE";
export const APPOINTMENT_EDIT = "APPOINTMENT_EDIT";
export const APPOINTMENT_DELETE = "APPOINTMENT_DELETE";

export const SOS_VIEW = "SOS_VIEW";
export const SOS_CREATE = "SOS_CREATE";
export const SOS_EDIT = "SOS_EDIT";

export const AVAILABILITY_VIEW = "AVAILABILITY_VIEW";
export const AVAILABILITY_EDIT = "AVAILABILITY_EDIT";

export const IP_ADMISSION_VIEW = "IP_ADMISSION_VIEW";
export const IP_ADMISSION_EDIT = "IP_ADMISSION_EDIT";
export const IP_ADMISSION_CREATE = "IP_ADMISSION_CREATE";
export const IP_NURSING_VIEW = "IP_NURSING_VIEW";
export const IP_NURSING_EDIT = "IP_NURSING_EDIT";
export const IP_NURSING_CREATE = "IP_NURSING_CREATE";
export const IP_MAR_VIEW = "IP_MAR_VIEW";
export const IP_MAR_EDIT = "IP_MAR_EDIT";
export const IP_MAR_CREATE = "IP_MAR_CREATE";
export const IP_MAR_ADMINISTER = "IP_MAR_ADMINISTER";
export const IP_MAR_CANCEL = "IP_MAR_CANCEL";
export const IP_MEDICINE_VIEW = "IP_MEDICINE_VIEW";
export const IP_MEDICINE_EDIT = "IP_MEDICINE_EDIT";
export const IP_MEDICINE_CREATE = "IP_MEDICINE_CREATE";

/** Granular pharmacy inventory (API also accepts IP_MEDICINE_* fallbacks). */
export const IP_PHARMACY_STOCK_VIEW = "IP_PHARMACY_STOCK_VIEW";
export const IP_PHARMACY_STOCK_RECEIVE = "IP_PHARMACY_STOCK_RECEIVE";
export const IP_PHARMACY_STOCK_ADJUST = "IP_PHARMACY_STOCK_ADJUST";
export const IP_PHARMACY_BATCH_MANAGE = "IP_PHARMACY_BATCH_MANAGE";

export const SURGERY_VIEW = "SURGERY_VIEW";
export const SURGERY_CREATE = "SURGERY_CREATE";
export const SURGERY_EDIT = "SURGERY_EDIT";
export const SURGERY_DELETE = "SURGERY_DELETE";

export function canViewSurgery(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, SURGERY_VIEW);
}

export function canCreateSurgery(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, SURGERY_CREATE);
}

export function canEditSurgery(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, SURGERY_EDIT);
}

export function canDeleteSurgery(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, SURGERY_DELETE);
}

export function canViewIpAdmissionBilling(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, IP_ADMISSION_VIEW);
}

export function canEditIpAdmissionBilling(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, IP_ADMISSION_EDIT);
}

export function canRecordIpAdmissionPayment(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, IP_ADMISSION_CREATE);
}

export function canViewIpMedicineBillingSummary(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, IP_MEDICINE_VIEW);
}

export function canDispenseIpMedicineFromPermissions(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, IP_MEDICINE_EDIT);
}

export function canRecordIpMedicinePaymentFromPermissions(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return hasPermissionCode(permissions, IP_MEDICINE_CREATE);
}

export function canViewIpNursing(permissions: string[], isSuperAdmin = false): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, IP_NURSING_VIEW) ||
    hasPermissionCode(permissions, IP_ADMISSION_VIEW)
  );
}

export function canDocumentIpNursing(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, IP_NURSING_EDIT) ||
    hasPermissionCode(permissions, IP_NURSING_CREATE)
  );
}

export function canViewIpMar(permissions: string[], isSuperAdmin = false): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, IP_MAR_VIEW) ||
    hasPermissionCode(permissions, IP_NURSING_VIEW) ||
    hasPermissionCode(permissions, IP_MEDICINE_VIEW) ||
    hasPermissionCode(permissions, "SESSION_VIEW") ||
    hasPermissionCode(permissions, "session:read")
  );
}

export function canAdministerIpMar(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, IP_MAR_ADMINISTER) ||
    hasPermissionCode(permissions, IP_MAR_CREATE)
  );
}

export function canRecordIpMarException(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, IP_MAR_ADMINISTER) ||
    hasPermissionCode(permissions, IP_MAR_CREATE) ||
    hasPermissionCode(permissions, IP_MAR_EDIT)
  );
}

export function canManageAllUsersFromPermissions(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, USER_CREATE) ||
    hasPermissionCode(permissions, "user:create")
  );
}

/** Minimum permissions to use the clinical Doctor Workspace. */
export function canAccessDoctorWorkspace(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, "SESSION_VIEW") &&
    hasPermissionCode(permissions, "RECORDING_CREATE")
  );
}

/** Whether the user should land in the admin panel (vs clinical workspace only). */
export function canViewAdminPanel(
  permissions: string[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true;
  return (
    hasPermissionCode(permissions, "USER_VIEW") ||
    hasPermissionCode(permissions, "ORGANIZATION_VIEW") ||
    hasPermissionCode(permissions, "ROLE_VIEW") ||
    hasPermissionCode(permissions, "DEPARTMENT_VIEW") ||
    hasPermissionCode(permissions, "REPORT_VIEW") ||
    hasPermissionCode(permissions, "PERMISSION_VIEW")
  );
}
