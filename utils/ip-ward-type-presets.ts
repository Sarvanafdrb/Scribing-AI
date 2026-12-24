export const IP_WARD_TYPE_OPTIONS = [
  { value: "general", label: "General" },
  { value: "icu", label: "ICU" },
  { value: "private", label: "Private Room" },
  { value: "semi_private", label: "Semi-Private" },
  { value: "nicu", label: "NICU" },
  { value: "picu", label: "PICU" },
  { value: "maternity", label: "Maternity" },
  { value: "emergency_observation", label: "Emergency Observation" },
] as const;

export type IpWardTypeValue = (typeof IP_WARD_TYPE_OPTIONS)[number]["value"];

export const ipWardTypeLabel = (value: string | null | undefined): string => {
  if (!value) return "—";
  const hit = IP_WARD_TYPE_OPTIONS.find((o) => o.value === value);
  return hit?.label ?? value;
};
