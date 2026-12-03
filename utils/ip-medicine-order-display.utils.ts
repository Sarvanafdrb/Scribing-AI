import type { IpMedicineOrder } from "@/types/ip-medicine-billing.types";

export const sortIpMedicineOrdersChronological = (
  orders: IpMedicineOrder[] | null | undefined,
): IpMedicineOrder[] => {
  if (!orders?.length) return [];
  return [...orders].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
};

export const formatIpMedicineOrderHeading = (
  order: IpMedicineOrder,
  fallbackIndex: number,
): string => {
  const seq = order.orderNumber ?? fallbackIndex + 1;
  if (order.roundLabel) {
    return `Order ${seq} · ${order.roundLabel}`;
  }
  const when = order.createdAt
    ? new Date(order.createdAt).toLocaleString()
    : "Unknown time";
  return `Order ${seq} · ${when}`;
};

export const medicineLineLabel = (line: {
  medicineNameSnapshot: string;
  strengthSnapshot?: string;
}): string => {
  const strength = line.strengthSnapshot?.trim();
  return strength
    ? `${line.medicineNameSnapshot} (${strength})`
    : line.medicineNameSnapshot;
};