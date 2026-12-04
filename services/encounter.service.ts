import { api } from "@/services/api";
import type {
  AdmitPatientData,
  CreateRoundData,
  DischargePatientData,
  DispositionType,
  DoctorQueueItem,
  EncounterBundle,
  IpRoundListItem,
} from "@/types/encounter.types";
import type { Session } from "@/types/session.types";
import type {
  IpVitalsTimeline,
  StructuredDischargeSummary,
} from "@/types/ip-clinical.types";

export const encounterService = {
  getForSession: async (sessionId: string): Promise<EncounterBundle> => {
    const response = await api.get(`/sessions/${sessionId}/encounter`);
    return response.data.data;
  },

  admitPatient: async (
    sessionId: string,
    data: AdmitPatientData,
  ): Promise<EncounterBundle> => {
    const response = await api.post(`/sessions/${sessionId}/encounter/admit`, data);
    return response.data.data;
  },

  dischargePatient: async (
    sessionId: string,
    data: DischargePatientData,
  ): Promise<EncounterBundle & { session: Session }> => {
    const response = await api.post(
      `/sessions/${sessionId}/encounter/discharge`,
      data,
    );
    return response.data.data;
  },

  createNextRound: async (
    sessionId: string,
    data: CreateRoundData = {},
  ): Promise<{ session: Session } & EncounterBundle> => {
    const response = await api.post(
      `/sessions/${sessionId}/encounter/rounds`,
      data,
    );
    return response.data.data;
  },

  startRoundForEncounter: async (
    encounterId: string,
    data: { roundScheduleId?: string; assignedDoctorId?: string } = {},
  ): Promise<{ session: Session } & EncounterBundle> => {
    const response = await api.post(
      `/sessions/encounters/${encounterId}/rounds/start`,
      data,
    );
    return response.data.data;
  },

  setDisposition: async (
    sessionId: string,
    disposition: DispositionType,
    options?: { followUpDate?: string },
  ): Promise<{ session: Session; encounter?: unknown }> => {
    const response = await api.post(`/sessions/${sessionId}/disposition`, {
      disposition,
      followUpDate: options?.followUpDate,
    });
    return response.data.data;
  },

  getDoctorQueue: async (params: {
    organizationId: string;
    doctorId?: string;
  }): Promise<{ items: DoctorQueueItem[]; dateKey: string }> => {
    const response = await api.get("/sessions/doctor-queue", { params });
    return response.data.data;
  },

  listIpRounds: async (params: {
    dateKey?: string;
    doctorId?: string;
    status?: string;
    ward?: string;
  }): Promise<IpRoundListItem[]> => {
    const response = await api.get("/sessions/ip-rounds", { params });
    return response.data.data;
  },

  skipRound: async (roundScheduleId: string, reason: string) => {
    const response = await api.patch(
      `/sessions/round-schedules/${roundScheduleId}/skip`,
      { reason },
    );
    return response.data.data;
  },

  assignRoundDoctor: async (roundScheduleId: string, doctorId: string) => {
    const response = await api.patch(
      `/sessions/round-schedules/${roundScheduleId}/assign`,
      { doctorId },
    );
    return response.data.data as {
      schedule?: unknown;
      warnings?: string[];
    };
  },

  reassignRoundDoctor: async (
    roundScheduleId: string,
    body: { newDoctorId: string; reason: string },
  ) => {
    const response = await api.patch(
      `/sessions/round-schedules/${roundScheduleId}/reassign`,
      body,
    );
    return response.data.data as {
      schedule?: unknown;
      warnings?: string[];
    };
  },

  rescheduleRound: async (
    roundScheduleId: string,
    body: { scheduledTime: string; reason: string },
  ) => {
    const response = await api.patch(
      `/sessions/round-schedules/${roundScheduleId}/reschedule`,
      body,
    );
    return response.data.data as {
      schedule?: unknown;
      warnings?: string[];
    };
  },

  previewRoundAssignment: async (
    roundScheduleId: string,
    doctorId: string,
  ): Promise<{
    canAssign: boolean;
    blockingReason: string | null;
    warnings: string[];
  }> => {
    const response = await api.get(
      `/sessions/round-schedules/${roundScheduleId}/assignment-preview`,
      { params: { doctorId } },
    );
    return response.data.data;
  },

  getStructuredDischargeSummary: async (
    encounterId: string,
  ): Promise<StructuredDischargeSummary> => {
    const response = await api.get(
      `/sessions/encounters/${encounterId}/structured-discharge-summary`,
    );
    return response.data.data;
  },

  getVitalsTimeline: async (encounterId: string): Promise<IpVitalsTimeline> => {
    const response = await api.get(
      `/sessions/encounters/${encounterId}/vitals-timeline`,
    );
    return response.data.data;
  },
};
