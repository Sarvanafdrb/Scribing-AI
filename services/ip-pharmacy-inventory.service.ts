import { api } from "@/services/api";

export type PharmacyBatchRow = {
  _id: string;
  batchNumber: string;
  expiryDate: string;
  availableQuantity: number;
  status: string;
};

export type PharmacyInventoryDashboard = {
  lowStockBatches: unknown[];
  outOfStockBatches: unknown[];
  expiringSoonBatches: unknown[];
  expiredBatches: unknown[];
  quarantinedBatches: unknown[];
  usableStockByMedicineId: Record<string, number>;
  recentMovements: unknown[];
};

const inventoryBase = "/ip-pharmacy/inventory";

export const ipPharmacyInventoryService = {
  async fetchDashboard(organizationId: string) {
    const res = await api.get<{ success: boolean; data: PharmacyInventoryDashboard }>(
      `${inventoryBase}/dashboard`,
      { params: { organizationId } },
    );
    return res.data.data;
  },

  async fetchFefoBatches(
    organizationId: string,
    medicineId: string,
    quantity: number,
  ) {
    const res = await api.get<{ success: boolean; data: PharmacyBatchRow[] }>(
      `${inventoryBase}/fefo`,
      { params: { organizationId, medicineId, quantity } },
    );
    return res.data.data;
  },

  async fetchMedicineBatches(organizationId: string, medicineId: string) {
    const res = await api.get<{ success: boolean; data: PharmacyBatchRow[] }>(
      `${inventoryBase}/medicines/${encodeURIComponent(medicineId)}/batches`,
      { params: { organizationId } },
    );
    return res.data.data;
  },
};