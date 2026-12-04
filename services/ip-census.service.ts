import axios from "axios";
import { api } from "@/services/api";
import type {
  IpCensusPatientsResponse,
  IpCensusStatusFilter,
  IpCensusSummary,
} from "@/types/ip-census.types";

const base = "/ip-admission/census";

export const getIpCensusApiErrorMessage = (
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

export type IpCensusPatientsQuery = {
  search?: string;
  wardId?: string;
  attendingDoctorId?: string;
  status?: IpCensusStatusFilter;
  page?: number;
  limit?: number;
};

export const ipCensusService = {
  getSummary: async (params?: { wardId?: string }): Promise<IpCensusSummary> => {
    const response = await api.get(`${base}/summary`, { params });
    return response.data.data;
  },

  listPatients: async (
    query: IpCensusPatientsQuery = {},
  ): Promise<IpCensusPatientsResponse> => {
    const response = await api.get(`${base}/patients`, { params: query });
    return response.data.data;
  },
};