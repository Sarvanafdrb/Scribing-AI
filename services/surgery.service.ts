import { api } from "@/services/api";
import type {
  CreateSurgeryData,
  UpdateSurgeryData,
  ListSurgeriesParams,
  Surgery,
  SurgeryDashboardCounts,
  SurgeryIpAdmission,
  SurgeryListResponse,
  SurgeryStaffMember,
  SurgeryStatus,
  SurgeryTeamMember,
  SurgeryCatalogMedicine,
  SurgeryCatalogBatch,
  SurgeryConsumable,
  SurgeryConsumablesResponse,
  SurgeryEquipmentUsage,
  SurgeryTeamRole,
  SurgeryEquipmentCondition,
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

  update: async (id: string, data: UpdateSurgeryData): Promise<Surgery> => {
    const response = await api.patch(
      `/surgeries/${encodeURIComponent(id)}`,
      data,
    );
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

  listCatalogMedicines: async (params?: {
    organizationId?: string;
    search?: string;
  }): Promise<SurgeryCatalogMedicine[]> => {
    const response = await api.get("/surgeries/catalog/medicines", { params });
    return (response.data.data || []) as SurgeryCatalogMedicine[];
  },

  listCatalogBatches: async (
    medicineId: string,
    organizationId?: string,
  ): Promise<SurgeryCatalogBatch[]> => {
    const response = await api.get(
      `/surgeries/catalog/medicines/${encodeURIComponent(medicineId)}/batches`,
      { params: { organizationId } },
    );
    return (response.data.data || []) as SurgeryCatalogBatch[];
  },

  listTeam: async (surgeryId: string): Promise<SurgeryTeamMember[]> => {
    const response = await api.get(
      `/surgeries/${encodeURIComponent(surgeryId)}/team`,
    );
    return (response.data.data || []) as SurgeryTeamMember[];
  },

  addTeamMember: async (
    surgeryId: string,
    data: {
      userId: string;
      role: SurgeryTeamRole;
      participationStartAt?: string;
      participationEndAt?: string;
      notes?: string;
    },
  ): Promise<SurgeryTeamMember> => {
    const response = await api.post(
      `/surgeries/${encodeURIComponent(surgeryId)}/team`,
      data,
    );
    return response.data.data as SurgeryTeamMember;
  },

  updateTeamMember: async (
    surgeryId: string,
    memberId: string,
    data: {
      role?: SurgeryTeamRole;
      participationStartAt?: string | null;
      participationEndAt?: string | null;
      notes?: string;
    },
  ): Promise<SurgeryTeamMember> => {
    const response = await api.patch(
      `/surgeries/${encodeURIComponent(surgeryId)}/team/${encodeURIComponent(memberId)}`,
      data,
    );
    return response.data.data as SurgeryTeamMember;
  },

  removeTeamMember: async (
    surgeryId: string,
    memberId: string,
  ): Promise<SurgeryTeamMember> => {
    const response = await api.delete(
      `/surgeries/${encodeURIComponent(surgeryId)}/team/${encodeURIComponent(memberId)}`,
    );
    return response.data.data as SurgeryTeamMember;
  },

  listConsumables: async (
    surgeryId: string,
  ): Promise<SurgeryConsumablesResponse> => {
    const response = await api.get(
      `/surgeries/${encodeURIComponent(surgeryId)}/consumables`,
    );
    return response.data.data as SurgeryConsumablesResponse;
  },

  addConsumable: async (
    surgeryId: string,
    data: {
      itemName: string;
      medicineId?: string | null;
      batchId?: string | null;
      unitOfMeasure: string;
      notes?: string;
      clientReferenceId: string;
    },
  ): Promise<SurgeryConsumable> => {
    const response = await api.post(
      `/surgeries/${encodeURIComponent(surgeryId)}/consumables`,
      data,
    );
    return response.data.data as SurgeryConsumable;
  },

  updateConsumable: async (
    surgeryId: string,
    consumableId: string,
    data: {
      itemName?: string;
      unitOfMeasure?: string;
      notes?: string;
      batchId?: string | null;
    },
  ): Promise<SurgeryConsumable> => {
    const response = await api.patch(
      `/surgeries/${encodeURIComponent(surgeryId)}/consumables/${encodeURIComponent(consumableId)}`,
      data,
    );
    return response.data.data as SurgeryConsumable;
  },

  issueConsumable: async (
    surgeryId: string,
    consumableId: string,
    data: {
      quantity: number;
      batchId?: string;
      notes?: string;
      clientReferenceId: string;
    },
  ): Promise<SurgeryConsumable> => {
    const response = await api.post(
      `/surgeries/${encodeURIComponent(surgeryId)}/consumables/${encodeURIComponent(consumableId)}/issue`,
      data,
    );
    return response.data.data as SurgeryConsumable;
  },

  recordConsumableUsed: async (
    surgeryId: string,
    consumableId: string,
    data: { quantity: number; notes?: string; clientReferenceId: string },
  ): Promise<SurgeryConsumable> => {
    const response = await api.post(
      `/surgeries/${encodeURIComponent(surgeryId)}/consumables/${encodeURIComponent(consumableId)}/used`,
      data,
    );
    return response.data.data as SurgeryConsumable;
  },

  returnConsumable: async (
    surgeryId: string,
    consumableId: string,
    data: { quantity: number; notes?: string; clientReferenceId: string },
  ): Promise<SurgeryConsumable> => {
    const response = await api.post(
      `/surgeries/${encodeURIComponent(surgeryId)}/consumables/${encodeURIComponent(consumableId)}/return`,
      data,
    );
    return response.data.data as SurgeryConsumable;
  },

  listEquipment: async (
    surgeryId: string,
  ): Promise<SurgeryEquipmentUsage[]> => {
    const response = await api.get(
      `/surgeries/${encodeURIComponent(surgeryId)}/equipment`,
    );
    return (response.data.data || []) as SurgeryEquipmentUsage[];
  },

  addEquipment: async (
    surgeryId: string,
    data: {
      equipmentName: string;
      identificationNumber?: string;
      usageStartAt?: string;
      usageEndAt?: string;
      condition?: SurgeryEquipmentCondition;
      notes?: string;
    },
  ): Promise<SurgeryEquipmentUsage> => {
    const response = await api.post(
      `/surgeries/${encodeURIComponent(surgeryId)}/equipment`,
      data,
    );
    return response.data.data as SurgeryEquipmentUsage;
  },

  updateEquipment: async (
    surgeryId: string,
    equipmentId: string,
    data: {
      equipmentName?: string;
      identificationNumber?: string;
      usageStartAt?: string | null;
      usageEndAt?: string | null;
      condition?: SurgeryEquipmentCondition;
      notes?: string;
    },
  ): Promise<SurgeryEquipmentUsage> => {
    const response = await api.patch(
      `/surgeries/${encodeURIComponent(surgeryId)}/equipment/${encodeURIComponent(equipmentId)}`,
      data,
    );
    return response.data.data as SurgeryEquipmentUsage;
  },

  removeEquipment: async (
    surgeryId: string,
    equipmentId: string,
  ): Promise<SurgeryEquipmentUsage> => {
    const response = await api.delete(
      `/surgeries/${encodeURIComponent(surgeryId)}/equipment/${encodeURIComponent(equipmentId)}`,
    );
    return response.data.data as SurgeryEquipmentUsage;
  },
};
