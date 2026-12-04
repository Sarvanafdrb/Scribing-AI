"use client";

import { useParams } from "next/navigation";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { IpNursingEncounterDesk } from "@/components/ip-nursing/IpNursingEncounterDesk";

export default function IpNursingEncounterPage() {
  const params = useParams();
  const encounterId = String(params.encounterId ?? "");

  return (
    <PermissionGuard
      permission={["IP_NURSING_VIEW", "ip_nursing:read"]}
      message="You do not have permission to access IP nursing."
    >
      <div className="space-y-4 p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
        <header>
          <h1 className="text-xl font-semibold">Inpatient nursing chart</h1>
          <p className="text-xs text-muted-foreground font-mono">{encounterId}</p>
        </header>
        <IpNursingEncounterDesk encounterId={encounterId} />
      </div>
    </PermissionGuard>
  );
}