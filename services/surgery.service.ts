import { api } from "@/services/api";
import type {
  CreateSurgeryData,
  ListSurgeriesParams,
  Surgery,
  SurgeryDashboardCounts,
  SurgeryIpAdmission,
  SurgeryListResponse,
  SurgeryStaffMember,
  SurgeryStatus,
} from "@/types/surgery.types";

export const surgeryService = {
  getDashboard: async (params?: {
    organizationId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<SurgeryDashboardCounts> => {
    const response = await api.get("/surgeries/dashboard", { params });
    return response.data.data as SurgeryDashboardCounts;
  },

  getAll: async (params?: ListSurgeriesParams): Promise<SurgeryListResponse> => {
    const response = await api.get("/surgeries", { params });
    const { data, pagination } = response.data;
    return {
      surgeries: (data || []) as Surgery[],
      total: pagination?.total || 0,
      page: pagination?.page || 1,
      limit: pagination?.limit || 20,
      totalPages: pagination?.totalPages || 1,
    };
  },

  getById: async (id: string): Promise<Surgery> => {
    const response = await api.get(`/surgeries/${encodeURIComponent(id)}`);
    return response.data.data as Surgery;
  },

  create: async (data: CreateSurgeryData): Promise<Surgery> => {
    const response = await api.post("/surgeries", data);
    return response.data.data as Surgery;
  },

  changeStatus: async (
    id: string,
    payload: { status: SurgeryStatus; cancellationReason?: string },
  ): Promise<Surgery> => {
    const response = await api.patch(
      `/surgeries/${encodeURIComponent(id)}/status`,
      payload,
    );
    return response.data.data as Surgery;
  },

  listStaff: async (params?: {
    organizationId?: string;
    search?: string;
  }): Promise<SurgeryStaffMember[]> => {
    const response = await api.get("/surgeries/staff", { params });
    return (response.data.data || []) as SurgeryStaffMember[];
  },

  listIpAdmissions: async (patientId: string): Promise<SurgeryIpAdmission[]> => {
    const response = await api.get("/surgeries/ip-admissions", {
      params: { patientId },
    });
    return (response.data.data || []) as SurgeryIpAdmission[];
  },
};
