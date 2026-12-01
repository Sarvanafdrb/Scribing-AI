"use client";

import { IpRoundsDesk } from "@/components/ip-rounds/IpRoundsDesk";
import { useAccessControl } from "@/hooks/useAccessControl";
import { AccessDenied } from "@/components/shared/AccessDenied";

export default function IpRoundsPage() {
  const { hasPermission } = useAccessControl();
  if (!hasPermission("session:read")) {
    return <AccessDenied message="You do not have access to IP doctor rounds." />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">IP Doctor Rounds</h1>
        <p className="text-sm text-muted-foreground">
          Morning, afternoon, and night rounds for admitted patients — assign,
          reschedule, or skip with documented reasons.
        </p>
      </header>
      <IpRoundsDesk />
    </div>
  );
}