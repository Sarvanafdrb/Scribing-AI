import { useQuery } from "@tanstack/react-query";
import { surgeryService } from "@/services/surgery.service";
import { surgeryKeys } from "@/services/surgery.queries";
import { useTenantScope } from "@/hooks/useTenantScope";
import type { ListSurgeriesParams } from "@/types/surgery.types";

export const useSurgeryDashboard = (params?: {
  organizationId?: string;
  dateFrom?: string;
  dateTo?: string;
  enabled?: boolean;
}) => {
  const { organizationId: scopedOrgId } = useTenantScope();
  const organizationId = params?.organizationId || scopedOrgId || "";
  const enabled = params?.enabled !== false && Boolean(organizationId);

  return useQuery({
    queryKey: surgeryKeys.dashboard({
      organizationId,
      dateFrom: params?.dateFrom || "",
      dateTo: params?.dateTo || "",
    }),
    queryFn: () =>
      surgeryService.getDashboard({
        organizationId,
        dateFrom: params?.dateFrom,
        dateTo: params?.dateTo,
      }),
    enabled,
    staleTime: 30 * 1000,
  });
};

export const useSurgeries = (
  params?: ListSurgeriesParams & { enabled?: boolean },
) => {
  const { organizationId: scopedOrgId } = useTenantScope();
  const organizationId = params?.organizationId || scopedOrgId || "";
  const page = params?.page || 1;
  const limit = params?.limit || 20;
  const enabled = params?.enabled !== false && Boolean(organizationId);

  const query = useQuery({
    queryKey: surgeryKeys.list({
      organizationId,
      search: params?.search || "",
      surgeonId: params?.surgeonId || "",
      surgeryType: params?.surgeryType || "",
      status: params?.status || "",
      category: params?.category || "",
      dateFrom: params?.dateFrom || "",
      dateTo: params?.dateTo || "",
      page,
      limit,
    }),
    queryFn: () =>
      surgeryService.getAll({
        organizationId,
        search: params?.search || undefined,
        surgeonId: params?.surgeonId || undefined,
        surgeryType: params?.surgeryType || undefined,
        status: params?.status || undefined,
        category: params?.category || undefined,
        dateFrom: params?.dateFrom || undefined,
        dateTo: params?.dateTo || undefined,
        page,
        limit,
      }),
    enabled,
    staleTime: 30 * 1000,
  });

  return {
    ...query,
    surgeries: query.data?.surgeries || [],
    total: query.data?.total || 0,
    page: query.data?.page || 1,
    limit: query.data?.limit || limit,
    totalPages: query.data?.totalPages || 1,
  };
};

export const useSurgery = (id?: string) =>
  useQuery({
    queryKey: surgeryKeys.detail(id || ""),
    queryFn: () => surgeryService.getById(id!),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });

export const useSurgeryStaff = (params?: {
  organizationId?: string;
  search?: string;
  enabled?: boolean;
}) => {
  const { organizationId: scopedOrgId } = useTenantScope();
  const organizationId = params?.organizationId || scopedOrgId || "";
  const enabled = params?.enabled !== false && Boolean(organizationId);

  return useQuery({
    queryKey: surgeryKeys.staff({
      organizationId,
      search: params?.search || "",
    }),
    queryFn: () =>
      surgeryService.listStaff({
        organizationId,
        search: params?.search || undefined,
      }),
    enabled,
    staleTime: 60 * 1000,
  });
};

export const useSurgeryIpAdmissions = (patientId?: string) =>
  useQuery({
    queryKey: surgeryKeys.ipAdmissions(patientId || ""),
    queryFn: () => surgeryService.listIpAdmissions(patientId!),
    enabled: Boolean(patientId),
  });
