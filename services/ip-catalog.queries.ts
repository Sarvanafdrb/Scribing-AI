export const ipCatalogKeys = {
  all: ["ip-catalog"] as const,
  dashboard: (wardId?: string) =>
    [...ipCatalogKeys.all, "dashboard", wardId ?? "all"] as const,
  wards: (includeInactive: boolean) =>
    [...ipCatalogKeys.all, "wards", includeInactive] as const,
  rooms: (wardId?: string, includeInactive?: boolean) =>
    [...ipCatalogKeys.all, "rooms", wardId ?? "all", includeInactive] as const,
  beds: (filters: {
    wardId?: string;
    roomId?: string;
    includeInactive?: boolean;
  }) => [...ipCatalogKeys.all, "beds", filters] as const,
  categories: (includeInactive: boolean) =>
    [...ipCatalogKeys.all, "categories", includeInactive] as const,
};