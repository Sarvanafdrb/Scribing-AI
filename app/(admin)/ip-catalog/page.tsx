"use client";

import { AccessDenied } from "@/components/shared/AccessDenied";
import { IpCatalogAdminPanel } from "@/components/ip-catalog/IpCatalogAdminPanel";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import { IP_ADMISSION_VIEW } from "@/constants/permissions";
import { useTenantScope } from "@/hooks/useTenantScope";

export default function IpCatalogPage() {
  const { organizationId, isSuperAdmin, isAllOrganizations } = useTenantScope();

  if (!organizationId && !isSuperAdmin) {
    return (
      <AccessDenied message="Your account must belong to an organization to manage wards and beds." />
    );
  }

  if (isSuperAdmin && (isAllOrganizations || !organizationId)) {
    return (
      <div className="glass mx-auto max-w-xl rounded-3xl p-8 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Select an organization
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a workspace from the header before editing the IP catalog.
        </p>
      </div>
    );
  }

  return (
    <PermissionGuard
      permission={[IP_ADMISSION_VIEW, "ip_admission:read"]}
      message="You do not have permission to manage the IP bed catalog."
    >
      <IpCatalogAdminPanel />
    </PermissionGuard>
  );
}