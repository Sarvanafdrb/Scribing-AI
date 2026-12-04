export type StructuredSummarySection = {
  key: string;
  label: string;
  status: "present" | "missing";
  value: string | null;
  source: string | null;
};

export type StructuredDischargeSummary = {
  encounterId: string;
  encounterCode: string;
  encounterStatus: string;
  compiledAt: string;
  reviewRequired: boolean;
  autoSigned: false;
  missingSectionCount: number;
  missingSections: string[];
  sections: StructuredSummarySection[];
  disclaimer: string;
};

export type IpVitalsTimelineReading = {
  sessionId: string;
  sessionCode: string;
  roundLabel: string | null;
  recordedAt: string;
  recordedByUserId: string | null;
  recordedByName: string | null;
  vitals: {
    temperature: number | null;
    pulse: number | null;
    bloodPressure: {
      systolic: number | null;
      diastolic: number | null;
    } | null;
    respiratoryRate: number | null;
    spo2: number | null;
    weight: number | null;
  };
  source: string;
};

export type IpVitalsTimeline = {
  encounterId: string;
  readingCount: number;
  readings: IpVitalsTimelineReading[];
  note?: string;
};