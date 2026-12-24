export const surgeryKeys = {
  all: ["surgeries"] as const,
  lists: () => [...surgeryKeys.all, "list"] as const,
  list: (filters: Record<string, unknown>) =>
    [...surgeryKeys.lists(), filters] as const,
  dashboard: (filters: Record<string, unknown>) =>
    [...surgeryKeys.all, "dashboard", filters] as const,
  details: () => [...surgeryKeys.all, "detail"] as const,
  detail: (id: string) => [...surgeryKeys.details(), id] as const,
  staff: (filters: Record<string, unknown>) =>
    [...surgeryKeys.all, "staff", filters] as const,
  ipAdmissions: (patientId: string) =>
    [...surgeryKeys.all, "ip-admissions", patientId] as const,
  catalogMedicines: (filters: Record<string, unknown>) =>
    [...surgeryKeys.all, "catalog-medicines", filters] as const,
  catalogBatches: (medicineId: string) =>
    [...surgeryKeys.all, "catalog-batches", medicineId] as const,
  team: (surgeryId: string) =>
    [...surgeryKeys.all, "team", surgeryId] as const,
  consumables: (surgeryId: string) =>
    [...surgeryKeys.all, "consumables", surgeryId] as const,
  equipment: (surgeryId: string) =>
    [...surgeryKeys.all, "equipment", surgeryId] as const,
  execution: (surgeryId: string) =>
    [...surgeryKeys.all, "execution", surgeryId] as const,
  vitals: (surgeryId: string) =>
    [...surgeryKeys.all, "vitals", surgeryId] as const,
  documentation: (surgeryId: string) =>
    [...surgeryKeys.all, "documentation", surgeryId] as const,
  attachments: (surgeryId: string) =>
    [...surgeryKeys.all, "attachments", surgeryId] as const,
};
