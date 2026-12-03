"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ipCatalogService } from "@/services/ip-catalog.service";
import { ipAdmissionBillingService } from "@/services/ip-admission-billing.service";
import { formatPaiseAsInr } from "@/utils/ip-money.utils";
import { useTenantScope } from "@/hooks/useTenantScope";
import type { AvailableCatalogBed } from "@/types/ip-admission-billing.types";
import type { IpCatalogRoom } from "@/types/ip-catalog.types";

export const ipAdmissionPickerKeys = {
  wards: (orgId: string) =>
    ["ip-admission", "picker", "wards", orgId] as const,
  rooms: (orgId: string, wardId: string) =>
    ["ip-admission", "picker", "rooms", orgId, wardId] as const,
  beds: (orgId: string, wardId: string, roomId: string) =>
    ["ip-admission", "picker", "beds", orgId, wardId, roomId] as const,
  availableClinical: (orgId: string) =>
    ["ip-admission", "picker", "available-clinical", orgId] as const,
};

interface IpCatalogBedPickerProps {
  value: string;
  onChange: (bedId: string) => void;
  onBedSelected?: (bed: AvailableCatalogBed | null) => void;
  /** Session / consultation hospital — ensures catalog API uses the right org. */
  organizationIdOverride?: string;
  variant?: "admin" | "clinical";
  enabled?: boolean;
  disabled?: boolean;
  onAvailabilityChange?: (hasAssignableBeds: boolean) => void;
}

export function IpCatalogBedPicker({
  value,
  onChange,
  onBedSelected,
  organizationIdOverride,
  variant = "admin",
  enabled = true,
  disabled,
  onAvailabilityChange,
}: IpCatalogBedPickerProps) {
  const { organizationId: tenantOrg, isScopeReady } = useTenantScope();
  const scopeOrg = (organizationIdOverride || tenantOrg || "").trim();
  const scopeReady = isScopeReady || Boolean(organizationIdOverride);
  const [wardId, setWardId] = useState("");
  const [roomId, setRoomId] = useState("");
  const isClinical = variant === "clinical";

  const orgHeaders = scopeOrg
    ? ({ "X-Workspace-Id": scopeOrg } as Record<string, string>)
    : undefined;

  const wardsQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.wards(scopeOrg),
    queryFn: () => ipCatalogService.listWards(false),
    enabled: enabled && scopeReady && Boolean(scopeOrg) && !isClinical,
  });

  const clinicalAvailableQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.availableClinical(scopeOrg),
    queryFn: () =>
      ipAdmissionBillingService.listAvailableCatalogBeds({}, orgHeaders),
    enabled: enabled && scopeReady && Boolean(scopeOrg) && isClinical,
  });

  const activeWards = useMemo(
    () => (wardsQuery.data ?? []).filter((w) => w.isActive),
    [wardsQuery.data],
  );

  const clinicalWards = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; availableCount: number }
    >();
    for (const bed of clinicalAvailableQuery.data ?? []) {
      const existing = map.get(bed.wardId);
      if (existing) existing.availableCount += 1;
      else
        map.set(bed.wardId, {
          id: bed.wardId,
          name: bed.wardName,
          availableCount: 1,
        });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [clinicalAvailableQuery.data]);

  const wardOptions = isClinical ? clinicalWards : activeWards;

  useEffect(() => {
    if (!onAvailabilityChange) return;
    if (isClinical) {
      if (
        clinicalAvailableQuery.isLoading ||
        clinicalAvailableQuery.isFetching
      ) {
        return;
      }
      if (clinicalAvailableQuery.isError) {
        onAvailabilityChange(false);
        return;
      }
      onAvailabilityChange((clinicalAvailableQuery.data?.length ?? 0) > 0);
      return;
    }
    if (wardsQuery.isLoading) return;
    onAvailabilityChange(
      activeWards.some((w) => (w.availableBedCount ?? 0) > 0),
    );
  }, [
    isClinical,
    clinicalAvailableQuery.data,
    clinicalAvailableQuery.isLoading,
    clinicalAvailableQuery.isFetching,
    clinicalAvailableQuery.isError,
    activeWards,
    wardsQuery.isLoading,
    onAvailabilityChange,
  ]);

  const roomsQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.rooms(scopeOrg, wardId),
    queryFn: () =>
      ipCatalogService.listRooms({
        wardId,
        includeInactive: false,
      }),
    enabled: enabled && scopeReady && Boolean(scopeOrg) && !isClinical && Boolean(wardId),
  });

  const clinicalRooms = useMemo((): Pick<
    IpCatalogRoom,
  "id" | "roomNumber" | "categoryName" | "ratePerDayPaise" | "isActive"
  >[] => {
    if (!wardId) return [];
    const map = new Map<
      string,
      Pick<
        IpCatalogRoom,
        "id" | "roomNumber" | "categoryName" | "ratePerDayPaise" | "isActive"
      >
    >();
    for (const bed of clinicalAvailableQuery.data ?? []) {
      if (bed.wardId !== wardId) continue;
      if (!map.has(bed.roomId)) {
        map.set(bed.roomId, {
          id: bed.roomId,
          roomNumber: bed.roomNumber,
          categoryName: bed.categoryName,
          ratePerDayPaise: bed.ratePerDayPaise,
          isActive: true,
        });
      }
    }
    return [...map.values()].sort((a, b) =>
      a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }),
    );
  }, [clinicalAvailableQuery.data, wardId]);

  const roomOptions: Array<
    Pick<
      IpCatalogRoom,
      "id" | "roomNumber" | "categoryName" | "ratePerDayPaise" | "isActive"
    >
  > = isClinical ? clinicalRooms : (roomsQuery.data ?? []);

  const bedsQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.beds(scopeOrg, wardId, roomId),
    queryFn: () =>
      ipAdmissionBillingService.listAvailableCatalogBeds(
        {
          wardId: wardId || undefined,
          roomId: roomId || undefined,
        },
        orgHeaders,
      ),
    enabled:
      enabled &&
      scopeReady &&
      Boolean(scopeOrg) &&
      !isClinical &&
      Boolean(wardId) &&
      Boolean(roomId),
  });

  const clinicalBeds = useMemo(() => {
    if (!roomId) return [];
    return (clinicalAvailableQuery.data ?? []).filter(
      (b) => b.roomId === roomId,
    );
  }, [clinicalAvailableQuery.data, roomId]);

  const bedOptions = isClinical ? clinicalBeds : bedsQuery.data ?? [];

  useEffect(() => {
    setRoomId("");
    onChange("");
    onBedSelected?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wardId]);

  useEffect(() => {
    onChange("");
    onBedSelected?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const handleBedChange = (bedId: string) => {
    onChange(bedId);
    const bed = bedOptions.find((b) => b.bedId === bedId) ?? null;
    onBedSelected?.(bed);
  };

  if (!enabled) return null;

  if (!scopeOrg) {
    return (
      <p className="text-sm text-amber-800">
        Organization context is missing for this consultation.
      </p>
    );
  }

  const loading = isClinical
    ? clinicalAvailableQuery.isLoading
    : wardsQuery.isLoading;

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading free beds from IP catalog…
      </div>
    );
  }

  if (isClinical && clinicalAvailableQuery.isError) {
    return (
      <p className="text-sm text-amber-800">
        Could not load the bed catalog (check API version and permissions). Your
        admin must deploy the latest API so doctors can pick free beds.
      </p>
    );
  }

  if (!wardOptions.length) {
    return (
      <p className="text-sm text-muted-foreground">
        {isClinical
          ? "No free beds right now. Add wards/beds in IP Bed Catalog, or wait until a bed is vacated."
          : "No active wards in the catalog. Configure them under IP Bed Catalog."}
      </p>
    );
  }

  const selectTriggerClass =
    "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm h-10";

  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs font-medium text-gray-500">Ward</Label>
        <Select
          value={wardId || undefined}
          onValueChange={setWardId}
          disabled={disabled}
        >
          <SelectTrigger className={selectTriggerClass}>
            <SelectValue placeholder="Select ward" />
          </SelectTrigger>
          <SelectContent>
            {wardOptions.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
                {"availableCount" in w
                  ? ` (${w.availableCount} free)`
                  : ` (${(w as { availableBedCount?: number }).availableBedCount ?? 0} available)`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {wardId ? (
        <div>
          <Label className="text-xs font-medium text-gray-500">Room</Label>
          {!isClinical && roomsQuery.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Select
              value={roomId || undefined}
              onValueChange={setRoomId}
              disabled={disabled}
            >
              <SelectTrigger className={selectTriggerClass}>
                <SelectValue placeholder="Select room" />
              </SelectTrigger>
              <SelectContent>
                {roomOptions
                  .filter((r) => (isClinical ? true : r.isActive !== false))
                  .map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Room {r.roomNumber}
                      {r.categoryName
                        ? ` · ${r.categoryName} (${formatPaiseAsInr(r.ratePerDayPaise ?? 0)}/day)`
                        : " · (no tariff)"}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          )}
        </div>
      ) : null}
      {roomId ? (
        <div>
          <Label className="text-xs font-medium text-gray-500">Bed (free)</Label>
          {!isClinical && bedsQuery.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Select
                value={value || undefined}
                onValueChange={handleBedChange}
                disabled={disabled}
              >
                <SelectTrigger className={selectTriggerClass}>
                  <SelectValue placeholder="Select bed" />
                </SelectTrigger>
                <SelectContent>
                  {bedOptions.map((bed) => (
                    <SelectItem key={bed.bedId} value={bed.bedId}>
                      Bed {bed.bedLabel}
                      {bed.tariffStatus === "missing"
                        ? " · tariff missing"
                        : bed.ratePerDayPaise != null
                          ? ` · ${formatPaiseAsInr(bed.ratePerDayPaise)}/day`
                          : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {bedOptions.length === 0 ? (
                <p className="mt-1 text-xs text-amber-700">
                  No free beds in this room.
                </p>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}