"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { encounterService } from "@/services/encounter.service";

type IpVitalsFlowsheetPanelProps = {
  encounterId: string;
  enabled?: boolean;
};

const formatBp = (vitals: {
  bloodPressure?: { systolic: number | null; diastolic: number | null } | null;
}) => {
  const bp = vitals.bloodPressure;
  if (!bp || (bp.systolic == null && bp.diastolic == null)) return "—";
  return `${bp.systolic ?? "—"}/${bp.diastolic ?? "—"}`;
};

export function IpVitalsFlowsheetPanel({
  encounterId,
  enabled = true,
}: IpVitalsFlowsheetPanelProps) {
  const query = useQuery({
    queryKey: ["ip-vitals-timeline", encounterId],
    queryFn: () => encounterService.getVitalsTimeline(encounterId),
    enabled: enabled && Boolean(encounterId),
  });

  if (query.isLoading) {
    return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
  }

  if (query.isError) {
    return (
      <p className="text-sm text-destructive">Could not load vitals history.</p>
    );
  }

  const data = query.data;
  if (!data?.readings.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No vitals recorded on inpatient consultation sessions yet.
        {data?.note ? ` ${data.note}` : ""}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{data.note}</p>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Round</TableHead>
              <TableHead>Temp</TableHead>
              <TableHead>Pulse</TableHead>
              <TableHead>BP</TableHead>
              <TableHead>SpO2</TableHead>
              <TableHead>Weight</TableHead>
              <TableHead>Recorded by</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.readings.map((row) => (
              <TableRow key={`${row.sessionId}-${row.recordedAt}`}>
                <TableCell className="text-xs whitespace-nowrap">
                  {new Date(row.recordedAt).toLocaleString()}
                </TableCell>
                <TableCell className="text-sm">{row.roundLabel ?? "—"}</TableCell>
                <TableCell>{row.vitals.temperature ?? "—"}</TableCell>
                <TableCell>{row.vitals.pulse ?? "—"}</TableCell>
                <TableCell>{formatBp(row.vitals)}</TableCell>
                <TableCell>{row.vitals.spo2 ?? "—"}</TableCell>
                <TableCell>{row.vitals.weight ?? "—"}</TableCell>
                <TableCell className="text-sm">
                  {row.recordedByName ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}