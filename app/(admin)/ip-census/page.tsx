"use client";

import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { IpCensusDashboard } from "@/components/ip-census/IpCensusDashboard";

export default function IpCensusPage() {
  return (
    <PermissionGuard
      permission={[
        "IP_ADMISSION_VIEW",
        "IP_NURSING_VIEW",
        "ip_admission:read",
        "ip_nursing:read",
      ]}
      message="You do not have permission to view the IP census."
    >
      <div className="space-y-4 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">IP Census</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live occupancy and active inpatient list for your organization.
          </p>
        </header>
        <IpCensusDashboard />
      </div>
    </PermissionGuard>
  );
}