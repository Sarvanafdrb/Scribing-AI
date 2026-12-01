"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IpPharmacyDesk } from "@/components/ip-pharmacy/IpPharmacyDesk";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { IP_MEDICINE_VIEW } from "@/constants/permissions";
import { isValidEncounterIdParam } from "@/utils/ip-medicine-billing.utils";

export default function IpPharmacyEncounterPage() {
  const params = useParams();
  const encounterId = String(params.encounterId ?? "");

  return (
    <PermissionGuard
      permission={[IP_MEDICINE_VIEW, "ip_medicine:read"]}
      message="You do not have permission to access IP pharmacy."
    >
      {!isValidEncounterIdParam(encounterId) ? (
        <div className="mx-auto max-w-3xl space-y-4 p-6">
          <p className="text-sm text-destructive">Invalid admission identifier.</p>
          <Button variant="outline" asChild>
            <Link href="/ip-pharmacy">Back to pharmacy search</Link>
          </Button>
        </div>
      ) : (
        <IpPharmacyDesk encounterId={encounterId} />
      )}
    </PermissionGuard>
  );
}