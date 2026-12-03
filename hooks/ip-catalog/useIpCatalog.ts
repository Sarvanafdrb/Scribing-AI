import { useQuery } from "@tanstack/react-query";
import { ipCatalogService, getIpCatalogApiErrorMessage } from "@/services/ip-catalog.service";
import { ipCatalogKeys } from "@/services/ip-catalog.queries";
import { useTenantScope } from "@/hooks/useTenantScope";
import type { IpCatalogRoomCategory } from "@/types/ip-catalog.types";

const normalizeCategory = (
  row: IpCatalogRoomCategory & { _id?: string },
): IpCatalogRoomCategory & { id: string } => ({
  ...row,
  id: row.id ?? row._id?.toString() ?? "",
});

export const useIpCatalogDashboard = (wardId?: string, enabled = true) => {
  const { organizationId, isScopeReady } = useTenantScope();
  return useQuery({
    queryKey: [...ipCatalogKeys.dashboard(wardId), organizationId],
    queryFn: () => ipCatalogService.getDashboard(wardId ? { wardId } : undefined),
    enabled: enabled && isScopeReady,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useIpCatalogWards = (includeInactive = true, enabled = true) => {
  const { organizationId, isScopeReady } = useTenantScope();
  return useQuery({
    queryKey: [...ipCatalogKeys.wards(includeInactive), organizationId],
    queryFn: () => ipCatalogService.listWards(includeInactive),
    enabled: enabled && isScopeReady,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useIpCatalogRooms = (
  params?: { wardId?: string; includeInactive?: boolean },
  enabled = true,
) => {
  const { organizationId } = useTenantScope();
  const includeInactive = params?.includeInactive ?? true;
  return useQuery({
    queryKey: [
      ...ipCatalogKeys.rooms(params?.wardId, includeInactive),
      organizationId,
    ],
    queryFn: () =>
      ipCatalogService.listRooms({
        wardId: params?.wardId,
        includeInactive,
      }),
    enabled,
    staleTime: 30_000,
  });
};

export const useIpCatalogBeds = (
  params?: {
    wardId?: string;
    roomId?: string;
    includeInactive?: boolean;
  },
  enabled = true,
) => {
  const { organizationId, isScopeReady } = useTenantScope();
  const filters = {
    wardId: params?.wardId,
    roomId: params?.roomId,
    includeInactive: params?.includeInactive ?? true,
  };
  return useQuery({
    queryKey: [...ipCatalogKeys.beds(filters), organizationId],
    queryFn: () => ipCatalogService.listBeds(filters),
    enabled: enabled && isScopeReady,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useIpCatalogCategories = (includeInactive = true, enabled = true) => {
  const { organizationId } = useTenantScope();
  return useQuery({
    queryKey: [...ipCatalogKeys.categories(includeInactive), organizationId],
    queryFn: async () => {
      const rows = await ipCatalogService.listCategories(includeInactive);
      return rows.map((r) =>
        normalizeCategory(r as IpCatalogRoomCategory & { _id?: string }),
      );
    },
    enabled,
    staleTime: 60_000,
  });
};

export { getIpCatalogApiErrorMessage };