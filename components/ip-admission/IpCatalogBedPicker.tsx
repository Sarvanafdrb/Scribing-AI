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
import type { AvailableCatalogBed } from "@/types/ip-admission-billing.types";

export const ipAdmissionPickerKeys = {
  wards: ["ip-admission", "picker", "wards"] as const,
  rooms: (wardId: string) =>
    ["ip-admission", "picker", "rooms", wardId] as const,
  beds: (wardId: string, roomId: string) =>
    ["ip-admission", "picker", "beds", wardId, roomId] as const,
};

interface IpCatalogBedPickerProps {
  value: string;
  onChange: (bedId: string) => void;
  onBedSelected?: (bed: AvailableCatalogBed | null) => void;
  enabled?: boolean;
  disabled?: boolean;
}

export function IpCatalogBedPicker({
  value,
  onChange,
  onBedSelected,
  enabled = true,
  disabled,
}: IpCatalogBedPickerProps) {
  const [wardId, setWardId] = useState("");
  const [roomId, setRoomId] = useState("");

  const wardsQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.wards,
    queryFn: () => ipCatalogService.listWards(false),
    enabled,
  });

  const activeWards = useMemo(
    () => (wardsQuery.data ?? []).filter((w) => w.isActive),
    [wardsQuery.data],
  );

  const roomsQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.rooms(wardId),
    queryFn: () =>
      ipCatalogService.listRooms({
        wardId,
        includeInactive: false,
      }),
    enabled: enabled && Boolean(wardId),
  });

  const bedsQuery = useQuery({
    queryKey: ipAdmissionPickerKeys.beds(wardId, roomId),
    queryFn: () =>
      ipAdmissionBillingService.listAvailableCatalogBeds({
        wardId: wardId || undefined,
        roomId: roomId || undefined,
      }),
    enabled: enabled && Boolean(wardId) && Boolean(roomId),
  });

  useEffect(() => {
    setRoomId("");
    onChange("");
    onBedSelected?.(null);
  }, [wardId]);

  useEffect(() => {
    onChange("");
    onBedSelected?.(null);
  }, [roomId]);

  const handleBedChange = (bedId: string) => {
    onChange(bedId);
    const bed =
      (bedsQuery.data ?? []).find((b) => b.bedId === bedId) ?? null;
    onBedSelected?.(bed);
  };

  if (!enabled) return null;

  if (wardsQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading ward catalog…
      </div>
    );
  }

  if (!activeWards.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No active wards in the catalog. An administrator can configure them under
        IP Bed Catalog.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Ward</Label>
        <Select
          value={wardId || undefined}
          onValueChange={setWardId}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select ward" />
          </SelectTrigger>
          <SelectContent>
            {activeWards.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name} ({w.availableBedCount} available beds)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {wardId ? (
        <div>
          <Label className="text-xs text-muted-foreground">Room</Label>
          {roomsQuery.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Select
              value={roomId || undefined}
              onValueChange={setRoomId}
              disabled={disabled}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select room" />
              </SelectTrigger>
              <SelectContent>
                {(roomsQuery.data ?? [])
                  .filter((r) => r.isActive)
                  .map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Room {r.roomNumber}
                      {r.categoryName
                        ? ` · ${r.categoryName} (${formatPaiseAsInr(r.ratePerDayPaise)}/day)`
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
          <Label className="text-xs text-muted-foreground">
            Available bed
          </Label>
          {bedsQuery.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Select
                value={value || undefined}
                onValueChange={handleBedChange}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select bed" />
                </SelectTrigger>
                <SelectContent>
                  {(bedsQuery.data ?? []).map((bed) => (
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
              {bedsQuery.data?.length === 0 ? (
                <p className="mt-1 text-xs text-amber-700">
                  No assignable beds in this room (occupied, reserved, or
                  maintenance).
                </p>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}