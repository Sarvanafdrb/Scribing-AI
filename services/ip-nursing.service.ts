import axios from "axios";
import { api } from "@/services/api";

const encounterBase = (encounterId: string) =>
  `/ip-admission/encounters/${encodeURIComponent(encounterId)}/nursing`;

export type IpNursingRecordType = "vitals" | "assessment" | "progress_note";

export type IpNursingRecord = {
  id: string;
  recordType: IpNursingRecordType;
  vitals: Record<string, unknown> | null;
  narrative: string | null;
  createdAt: string;
  createdBy: string | null;
  clientReferenceId: string | null;
};

export type CreateIpNursingRecordInput = {
  recordType: IpNursingRecordType;
  vitals?: {
    temperature?: number;
    heartRate?: number;
    spo2?: number;
    weight?: number;
    bloodPressure?: { systolic?: number; diastolic?: number };
  };
  narrative?: string;
  clientReferenceId?: string;
};

export const getIpNursingApiErrorMessage = (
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

export const ipNursingService = {
  listRecords: async (
    encounterId: string,
    params?: { recordType?: IpNursingRecordType | "all"; limit?: number },
  ): Promise<IpNursingRecord[]> => {
    const response = await api.get(`${encounterBase(encounterId)}/records`, {
      params,
    });
    return response.data.data;
  },

  createRecord: async (
    encounterId: string,
    body: CreateIpNursingRecordInput,
  ): Promise<{
    id: string;
    idempotent: boolean;
    recordType: IpNursingRecordType;
    createdAt: string;
  }> => {
    const response = await api.post(`${encounterBase(encounterId)}/records`, body);
    return response.data.data;
  },

  getTimeline: async (encounterId: string) => {
    const response = await api.get(`${encounterBase(encounterId)}/timeline`);
    return response.data.data as {
      nursingRecords: IpNursingRecord[];
      sessionVitals: unknown[];
      marAvailable: boolean;
      marNote: string;
    };
  },
};