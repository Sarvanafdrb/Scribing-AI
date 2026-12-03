import axios from "axios";
import { api } from "@/services/api";
import type {
  IpCatalogBed,
  IpCatalogDashboard,
  IpCatalogRoom,
  IpCatalogRoomCategory,
  IpCatalogWard,
} from "@/types/ip-catalog.types";

const base = "/ip-admission/catalog";

export const getIpCatalogApiErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  if (axios.isAxiosError(error)) {
    const msg = error.response?.data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

export const ipCatalogService = {
  getDashboard: async (params?: { wardId?: string }): Promise<IpCatalogDashboard> => {
    const response = await api.get(`${base}/dashboard`, { params });
    return response.data.data;
  },

  listWards: async (includeInactive = false): Promise<IpCatalogWard[]> => {
    const response = await api.get(`${base}/wards`, {
      params: { includeInactive: includeInactive ? "true" : undefined },
    });
    const rows = response.data.data ?? [];
    return rows.map((w: IpCatalogWard & { _id?: string }) => ({
      ...w,
      id: w.id ?? w._id?.toString() ?? "",
    }));
  },

  createWard: async (body: {
    code: string;
    name: string;
    wardType?: import("@/types/ip-catalog.types").IpCatalogWardType | null;
  }) => {
    const response = await api.post(`${base}/wards`, body);
    return response.data.data;
  },

  updateWard: async (
    wardId: string,
    body: {
      code?: string;
      name?: string;
      wardType?: import("@/types/ip-catalog.types").IpCatalogWardType | null;
    },
  ) => {
    const response = await api.patch(`${base}/wards/${wardId}`, body);
    return response.data.data;
  },

  setWardActive: async (wardId: string, isActive: boolean) => {
    const response = await api.patch(`${base}/wards/${wardId}/active`, {
      isActive,
    });
    return response.data.data;
  },

  listRooms: async (params?: {
    wardId?: string;
    includeInactive?: boolean;
  }): Promise<IpCatalogRoom[]> => {
    const response = await api.get(`${base}/rooms`, {
      params: {
        wardId: params?.wardId,
        includeInactive: params?.includeInactive ? "true" : undefined,
      },
    });
    const rows = response.data.data ?? [];
    return rows.map((r: IpCatalogRoom & { _id?: string }) => ({
      ...r,
      id: r.id ?? r._id?.toString() ?? "",
    }));
  },

  createRoom: async (body: {
    wardId: string;
    roomNumber: string;
    defaultCategoryId?: string;
  }) => {
    const response = await api.post(`${base}/rooms`, body);
    return response.data.data;
  },

  updateRoom: async (
    roomId: string,
    body: { roomNumber?: string; defaultCategoryId?: string | null },
  ) => {
    const response = await api.patch(`${base}/rooms/${roomId}`, body);
    return response.data.data;
  },

  setRoomActive: async (roomId: string, isActive: boolean) => {
    const response = await api.patch(`${base}/rooms/${roomId}/active`, {
      isActive,
    });
    return response.data.data;
  },

  listBeds: async (params?: {
    wardId?: string;
    roomId?: string;
    includeInactive?: boolean;
  }): Promise<IpCatalogBed[]> => {
    const response = await api.get(`${base}/beds`, {
      params: {
        wardId: params?.wardId,
        roomId: params?.roomId,
        includeInactive: params?.includeInactive ? "true" : undefined,
      },
    });
    return response.data.data;
  },

  createBed: async (body: { roomId: string; bedLabel: string }) => {
    const response = await api.post(`${base}/beds`, body);
    return response.data.data;
  },

  updateBed: async (
    bedId: string,
    body: {
      bedLabel?: string;
      operationalStatus?: "available" | "reserved" | "maintenance";
    },
  ) => {
    const response = await api.patch(`${base}/beds/${bedId}`, body);
    return response.data.data;
  },

  setBedActive: async (bedId: string, isActive: boolean) => {
    const response = await api.patch(`${base}/beds/${bedId}/active`, {
      isActive,
    });
    return response.data.data;
  },

  listCategories: async (includeInactive = false): Promise<IpCatalogRoomCategory[]> => {
    const response = await api.get(`${base}/room-categories`, {
      params: { includeInactive: includeInactive ? "true" : undefined },
    });
    return response.data.data;
  },

  createCategory: async (body: {
    code: string;
    name: string;
    ratePerDayPaise: number;
  }) => {
    const response = await api.post(`${base}/room-categories`, body);
    return response.data.data;
  },

  updateCategory: async (
    categoryId: string,
    body: {
      code?: string;
      name?: string;
      ratePerDayPaise?: number;
      isActive?: boolean;
    },
  ) => {
    const response = await api.patch(
      `${base}/room-categories/${categoryId}`,
      body,
    );
    return response.data.data;
  },
};