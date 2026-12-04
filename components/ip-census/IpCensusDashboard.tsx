"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ipCensusService, getIpCensusApiErrorMessage } from "@/services/ip-census.service";
import { ipCatalogService } from "@/services/ip-catalog.service";
import type { IpCensusStatusFilter } from "@/types/ip-census.types";
import { formatIpEncounterStatusLabel } from "@/utils/ip-admission-billing.utils";

type IpCensusDashboardProps = {
  /** When true, open patient rows in IP Nursing chart instead of billing. */
  nursingMode?: boolean;
};

export function IpCensusDashboard({ nursingMode = false }: IpCensusDashboardProps) {
  const [search, setSearch] = useState("");
  const [wardId, setWardId] = useState<string>("all");
  const [doctorId, setDoctorId] = useState<string>("all");
  const [status, setStatus] = useState<IpCensusStatusFilter>("all");
  const [page, setPage] = useState(1);

  const wardsQuery = useQuery({
    queryKey: ["ip-catalog", "wards"],
    queryFn: () => ipCatalogService.listWards(false),
  });

  const summaryQuery = useQuery({
    queryKey: ["ip-census", "summary", wardId],
    queryFn: () =>
      ipCensusService.getSummary(
        wardId !== "all" ? { wardId } : undefined,
      ),
  });

  const patientsQuery = useQuery({
    queryKey: ["ip-census", "patients", search, wardId, doctorId, status, page],
    queryFn: () =>
      ipCensusService.listPatients({
        search: search.trim() || undefined,
        wardId: wardId !== "all" ? wardId : undefined,
        attendingDoctorId: doctorId !== "all" ? doctorId : undefined,
        status,
        page,
        limit: 25,
      }),
  });

  const doctorOptions = useMemo(
    () => summaryQuery.data?.byDoctor ?? [],
    [summaryQuery.data?.byDoctor],
  );

  const totalPages = patientsQuery.data?.pagination.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Active inpatients only — clinically discharged patients are excluded from
        census counts.
      </p>

      {summaryQuery.isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      ) : summaryQuery.isError ? (
        <p className="text-sm text-destructive">
          {getIpCensusApiErrorMessage(
            summaryQuery.error,
            "Could not load census summary.",
          )}
        </p>
      ) : summaryQuery.data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Active inpatients", summaryQuery.data.totalActivePatients],
            ["Ready for discharge", summaryQuery.data.readyForDischargeCount],
            ["Admitted today", summaryQuery.data.admittedTodayCount],
            ["Beds occupied", summaryQuery.data.beds.occupiedBedCount],
            ["Beds available", summaryQuery.data.beds.availableBedCount],
            ["Active beds", summaryQuery.data.beds.activeBedCount],
            ["Reserved", summaryQuery.data.beds.reservedBedCount],
            ["Maintenance", summaryQuery.data.beds.maintenanceBedCount],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-xl border bg-card p-4 shadow-sm"
            >
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-2xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {summaryQuery.data ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border p-4">
            <h3 className="text-sm font-semibold mb-2">By ward</h3>
            <ul className="space-y-1 text-sm">
              {summaryQuery.data.byWard.length ? (
                summaryQuery.data.byWard.map((row) => (
                  <li key={row.wardId ?? row.wardName} className="flex justify-between">
                    <span>{row.wardName}</span>
                    <span className="font-medium tabular-nums">{row.count}</span>
                  </li>
                ))
              ) : (
                <li className="text-muted-foreground">No active patients</li>
              )}
            </ul>
          </div>
          <div className="rounded-xl border p-4">
            <h3 className="text-sm font-semibold mb-2">By room</h3>
            <ul className="space-y-1 text-sm max-h-48 overflow-y-auto">
              {summaryQuery.data.byRoom.length ? (
                summaryQuery.data.byRoom.map((row) => (
                  <li key={row.roomId} className="flex justify-between gap-2">
                    <span className="truncate">
                      {row.wardName} / {row.roomNumber}
                    </span>
                    <span className="font-medium tabular-nums">{row.count}</span>
                  </li>
                ))
              ) : (
                <li className="text-muted-foreground">No catalog allocations</li>
              )}
            </ul>
          </div>
          <div className="rounded-xl border p-4">
            <h3 className="text-sm font-semibold mb-2">By attending doctor</h3>
            <ul className="space-y-1 text-sm">
              {summaryQuery.data.byDoctor.map((row) => (
                <li key={row.doctorId} className="flex justify-between gap-2">
                  <span className="truncate">{row.doctorName}</span>
                  <span className="font-medium tabular-nums">{row.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <section className="rounded-xl border p-4 space-y-4">
        <h2 className="text-lg font-semibold">Inpatient census list</h2>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search patient or encounter…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            value={wardId}
            onValueChange={(value) => {
              setWardId(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Ward" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All wards</SelectItem>
              {(wardsQuery.data ?? []).map((w) => (
                <SelectItem key={w.id} value={w.id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={doctorId}
            onValueChange={(value) => {
              setDoctorId(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Doctor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All doctors</SelectItem>
              {doctorOptions.map((d) => (
                <SelectItem key={d.doctorId} value={d.doctorId}>
                  {d.doctorName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as IpCensusStatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All active statuses</SelectItem>
              <SelectItem value="admitted">Admitted</SelectItem>
              <SelectItem value="under_treatment">Under treatment</SelectItem>
              <SelectItem value="ready_for_discharge">Ready for discharge</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {patientsQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : patientsQuery.isError ? (
          <p className="text-sm text-destructive">
            {getIpCensusApiErrorMessage(
              patientsQuery.error,
              "Could not load patients.",
            )}
          </p>
        ) : !patientsQuery.data?.items.length ? (
          <p className="text-sm text-muted-foreground">
            No active inpatients match your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ward / bed</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Admitted</TableHead>
                  <TableHead>LOS (days)</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {patientsQuery.data.items.map((row) => (
                  <TableRow key={row.encounterId}>
                    <TableCell>
                      <div className="font-medium">{row.patientName ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {row.encounterCode}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {formatIpEncounterStatusLabel(row.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.catalogWardName
                        ? `${row.catalogWardName} / ${row.catalogRoomNumber ?? "—"} / ${row.catalogBedLabel ?? "—"}`
                        : `${row.clinicalWard ?? "—"} / ${row.clinicalBed ?? "—"}`}
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.attendingDoctorName ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.admittedAt
                        ? new Date(row.admittedAt).toLocaleString()
                        : "—"}
                    </TableCell>
                    <TableCell>{row.lengthOfStayDays ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" asChild>
                        <Link
                          href={
                            nursingMode
                              ? `/ip-nursing/encounters/${row.encounterId}`
                              : `/ip-billing/encounters/${row.encounterId}`
                          }
                        >
                          {nursingMode ? "Nursing chart" : "Billing"}
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}