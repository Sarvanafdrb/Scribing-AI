"use client";

import { IpAdmissionBillingSearch } from "@/components/ip-billing/IpAdmissionBillingSearch";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import {
  IP_ADMISSION_VIEW,
} from "@/constants/permissions";

export default function IpBillingIndexPage() {
  return (
    <PermissionGuard
      permission={[IP_ADMISSION_VIEW, "ip_admission:read"]}
      message="You do not have permission to view IP admission billing."
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="glass rounded-3xl p-8">
          <h1 className="text-2xl font-semibold">IP admission billing</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Search inpatient admissions to open the billing desk for room rent,
            other charges, payments, and discharge statements.
          </p>
        </div>
        <div className="glass rounded-3xl p-6">
          <IpAdmissionBillingSearch />
        </div>
      </div>
    </PermissionGuard>
  );
}