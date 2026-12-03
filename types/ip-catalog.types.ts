export type IpCatalogWardType =
  | "general"
  | "icu"
  | "private"
  | "semi_private"
  | "nicu"
  | "picu"
  | "maternity"
  | "emergency_observation";

export interface IpCatalogWard {
  id: string;
  code: string;
  name: string;
  wardType?: IpCatalogWardType | null;
  isActive: boolean;
  roomCount: number;
  bedCount: number;
  activeBedCount: number;
  occupiedBedCount: number;
  availableBedCount: number;
}

export interface IpCatalogRoom {
  id: string;
  wardId: string;
  wardName: string | null;
  roomNumber: string;
  defaultCategoryId: string | null;
  categoryName: string | null;
  ratePerDayPaise: number | null;
  isActive: boolean;
  bedCount: number;
}

export type BedOccupancyStatus =
  | "occupied"
  | "available"
  | "reserved"
  | "maintenance"
  | "inactive";

export interface IpCatalogBed {
  id: string;
  bedLabel: string;
  roomId: string;
  roomNumber: string | null;
  wardId: string | null;
  wardName: string | null;
  isActive: boolean;
  operationalStatus: "available" | "reserved" | "maintenance";
  occupancyStatus: BedOccupancyStatus;
  currentPatient: { patientId: string; name: string } | null;
}

export interface IpCatalogRoomCategory {
  _id: string;
  id?: string;
  code: string;
  name: string;
  ratePerDayPaise: number;
  currency?: string;
  isActive: boolean;
}

export interface IpCatalogDashboard {
  wardId: string | null;
  wardCount: number;
  roomCount: number;
  /** Active + inactive beds in scoped active rooms/wards */
  bedCount: number;
  activeBedCount?: number;
  occupiedBedCount: number;
  availableBedCount: number;
  reservedBedCount: number;
  maintenanceBedCount: number;
  inactiveBedCount: number;
}