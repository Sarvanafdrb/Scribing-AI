"use client";

import { IpPharmacyAdmissionSearch } from "@/components/ip-pharmacy/IpPharmacyAdmissionSearch";
import { IpPharmacyInventoryPanel } from "@/components/ip-pharmacy/IpPharmacyInventoryPanel";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { useAccessControl } from "@/hooks/useAccessControl";
import { IP_MEDICINE_VIEW } from "@/constants/permissions";

export default function IpPharmacyIndexPage() {
  const { organizationId } = useAccessControl();

  return (
    <PermissionGuard
      permission={[IP_MEDICINE_VIEW, "ip_medicine:read"]}
      message="You do not have permission to access IP pharmacy."
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="glass rounded-3xl p-8">
          <h1 className="text-2xl font-semibold">IP pharmacy</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Find inpatient admissions to dispense medicines, record payments, and
            manage returns. This search does not include clinical notes or billing
            totals.
          </p>
        </div>
        <IpPharmacyInventoryPanel organizationId={organizationId || undefined} />
        <div className="glass rounded-3xl p-6">
          <IpPharmacyAdmissionSearch />
        </div>
      </div>
    </PermissionGuard>
  );
}