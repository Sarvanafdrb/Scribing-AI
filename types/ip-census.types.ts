export type IpCensusStatusFilter =
  | "all"
  | "admitted"
  | "under_treatment"
  | "ready_for_discharge";

export type IpCensusSummary = {
  scopeWardId: string | null;
  totalActivePatients: number;
  readyForDischargeCount: number;
  admittedTodayCount: number;
  beds: {
    wardCount: number;
    roomCount: number;
    activeBedCount: number;
    occupiedBedCount: number;
    availableBedCount: number;
    reservedBedCount: number;
    maintenanceBedCount: number;
  };
  byWard: Array<{
    wardId: string | null;
    wardName: string;
    count: number;
  }>;
  byRoom: Array<{
    roomId: string;
    roomNumber: string;
    wardName: string;
    count: number;
  }>;
  byDoctor: Array<{
    doctorId: string;
    doctorName: string;
    count: number;
  }>;
};

export type IpCensusPatientRow = {
  encounterId: string;
  encounterCode: string;
  status: string;
  patientId: string | null;
  patientCode: string | null;
  patientName: string | null;
  attendingDoctorId: string | null;
  attendingDoctorName: string | null;
  admittedAt: string | null;
  lengthOfStayDays: number | null;
  clinicalWard: string | null;
  clinicalBed: string | null;
  catalogWardId: string | null;
  catalogWardName: string | null;
  catalogRoomNumber: string | null;
  catalogBedLabel: string | null;
  isReadyForDischarge: boolean;
  isActiveInpatient: boolean;
};

export type IpCensusPatientsResponse = {
  items: IpCensusPatientRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};