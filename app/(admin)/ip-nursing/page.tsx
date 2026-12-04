"use client";

import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { IpCensusDashboard } from "@/components/ip-census/IpCensusDashboard";

export default function IpNursingPage() {
  return (
    <PermissionGuard
      permission={["IP_NURSING_VIEW", "ip_nursing:read"]}
      message="You do not have permission to access IP nursing."
    >
      <div className="space-y-4 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">IP Nursing</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Active inpatient list and nursing documentation on the Admin side — no
            separate nurse workspace.
          </p>
        </header>
        <IpCensusDashboard nursingMode />
      </div>
    </PermissionGuard>
  );
}