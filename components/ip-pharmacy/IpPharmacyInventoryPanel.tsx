"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useAccessControl } from "@/hooks/useAccessControl";
import { ipPharmacyInventoryService } from "@/services/ip-pharmacy-inventory.service";

type Props = {
  organizationId: string | undefined;
};

export function IpPharmacyInventoryPanel({ organizationId }: Props) {
  const { hasPermission } = useAccessControl();
  const canView =
    hasPermission("IP_PHARMACY_STOCK_VIEW") ||
    hasPermission("IP_MEDICINE_VIEW");

  const dashboardQuery = useQuery({
    queryKey: ["ip-pharmacy-inventory", "dashboard", organizationId],
    queryFn: () => ipPharmacyInventoryService.fetchDashboard(organizationId!),
    enabled: Boolean(organizationId && canView),
    staleTime: 30_000,
  });

  if (!canView || !organizationId) return null;

  const data = dashboardQuery.data;

  return (
    <section className="glass rounded-3xl p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Inventory alerts</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Usable stock excludes expired and quarantined batches.
        </p>
      </div>
      {dashboardQuery.isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      ) : dashboardQuery.isError ? (
        <p className="text-sm text-destructive">Unable to load inventory dashboard.</p>
      ) : data ? (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Low stock batches</dt>
            <dd className="font-medium">{data.lowStockBatches.length}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Out of stock</dt>
            <dd className="font-medium">{data.outOfStockBatches.length}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Expiring soon (30d)</dt>
            <dd className="font-medium">{data.expiringSoonBatches.length}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Quarantined</dt>
            <dd className="font-medium">{data.quarantinedBatches.length}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}