/** Common IP room tariff categories — used in catalog “Add category” dropdowns. */
export const ROOM_CATEGORY_PRESETS = [
  { code: "GEN", name: "General" },
  { code: "ECON", name: "Economy" },
  { code: "SEMI", name: "Semi Private" },
  { code: "PVT", name: "Private" },
  { code: "DELUX", name: "Deluxe" },
  { code: "SUITE", name: "Suite" },
  { code: "ICU", name: "ICU" },
  { code: "NICU", name: "NICU" },
  { code: "PICU", name: "PICU" },
  { code: "HDU", name: "High Dependency" },
  { code: "ISO", name: "Isolation" },
  { code: "MAT", name: "Maternity" },
  { code: "PED", name: "Pediatric" },
  { code: "NB", name: "Newborn" },
] as const;
