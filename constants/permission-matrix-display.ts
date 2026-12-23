import {
  PERMISSION_ACTIONS,
  PERMISSION_MODULES,
  type PermissionActionId,
} from "./permissions";

/** One row in the Permissions matrix (label = sidebar page when applicable). */
export type PermissionMatrixDisplayRow = {
  rowKey: string;
  label: string;
  /** Permission documents in Mongo use this `module` field. */
  sourceModuleId: string;
  /** When set, only these action columns show checkboxes (others show —). */
  onlyActions?: readonly PermissionActionId[];
  /** Map standard matrix column id → permission `code` (e.g. supplemental MAR actions). */
  permissionCodeByColumn?: Partial<Record<PermissionActionId, string>>;
};

const HIDDEN_MATRIX_MODULES = new Set([
  "ip_admission",
  "ip_medicine",
  "ip_nursing",
  "ip_mar",
  "sos",
]);

const IP_PAGE_ROWS: PermissionMatrixDisplayRow[] = [
  { rowKey: "ip-billing", label: "IP Billing", sourceModuleId: "ip_admission" },
  {
    rowKey: "ip-catalog",
    label: "IP Bed Catalog",
    sourceModuleId: "ip_admission",
  },
  {
    rowKey: "ip-census",
    label: "IP Census",
    sourceModuleId: "ip_admission",
  },
  {
    rowKey: "ip-nursing",
    label: "IP Nursing",
    sourceModuleId: "ip_nursing",
  },
  {
    rowKey: "ip-mar",
    label: "IP MAR",
    sourceModuleId: "ip_mar",
    onlyActions: ["view", "create", "edit"],
    permissionCodeByColumn: {
      create: "IP_MAR_ADMINISTER",
      edit: "IP_MAR_CANCEL",
    },
  },
  {
    rowKey: "ip-rounds",
    label: "IP Rounds",
    sourceModuleId: "sessions",
    onlyActions: ["view"],
  },
  { rowKey: "ip-pharmacy", label: "IP Pharmacy", sourceModuleId: "ip_medicine" },
];

/** Matrix row order: one line per screen, inpatient pages after History. */
export function buildPermissionMatrixRows(): PermissionMatrixDisplayRow[] {
  const rows: PermissionMatrixDisplayRow[] = [];

  for (const module of PERMISSION_MODULES) {
    if (HIDDEN_MATRIX_MODULES.has(module.id)) continue;
    if (module.id === "sessions") continue;

    rows.push({
      rowKey: module.id,
      label: module.label,
      sourceModuleId: module.id,
    });

    if (module.id === "history") {
      rows.push(...IP_PAGE_ROWS);
      rows.push({
        rowKey: "sessions",
        label: "Sessions",
        sourceModuleId: "sessions",
      });
    }
  }

  return rows;
}

export const isActionShownForMatrixRow = (
  row: PermissionMatrixDisplayRow,
  actionId: PermissionActionId,
) => !row.onlyActions || row.onlyActions.includes(actionId);

export { PERMISSION_ACTIONS };