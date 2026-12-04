"use client";
import { useParams } from "next/navigation";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { IpMarEncounterDesk } from "@/components/ip-mar/IpMarEncounterDesk";
export default function IpMarEncounterPage() {
  const encounterId = String(useParams().encounterId ?? "");
  return (
    <PermissionGuard
      permission={[
        "IP_MAR_VIEW",
        "IP_MAR_ADMINISTER",
        "ip_mar:read",
        "IP_NURSING_VIEW",
        "ip_nursing:read",
      ]}
      message="You do not have permission to access MAR."
    >
      <div className="space-y-4 p-4 sm:p-6 max-w-6xl mx-auto">
        <h1 className="text-xl font-semibold">Medication administration record</h1>
        <IpMarEncounterDesk encounterId={encounterId} />
      </div>
    </PermissionGuard>
  );
}