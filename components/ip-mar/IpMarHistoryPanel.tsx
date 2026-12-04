"use client";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canViewIpMar } from "@/constants/permissions";
import { useAccessControl } from "@/hooks/useAccessControl";
import { ipMarService } from "@/services/ip-mar.service";

export function IpMarHistoryPanel({ encounterId }: { encounterId: string }) {
  const { user, isSuperAdmin } = useAccessControl();
  const enabled = canViewIpMar(user?.permissions ?? [], isSuperAdmin);
  const query = useQuery({
    queryKey: ["ip-mar", "board", encounterId],
    queryFn: () => ipMarService.getBoard(encounterId),
    enabled: enabled && Boolean(encounterId),
  });
  if (!enabled) return null;
  if (query.isLoading) return <Loader2 className="h-4 w-4 animate-spin" />;
  if (query.isError) return <p className="text-sm text-muted-foreground">MAR history unavailable.</p>;
  const rows = query.data?.history ?? [];
  if (!rows.length) return <p className="text-sm text-muted-foreground">No nurse administrations recorded yet.</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Nurse</TableHead>
              <TableHead>Medicine</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Route</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(0, 20).map((row) => (
            <TableRow key={row.id}>
              <TableCell className="text-xs">{new Date(row.administeredAt || row.recordedAt).toLocaleString()}</TableCell>
              <TableCell className="text-sm">{row.administeredByName ?? "—"}</TableCell>
              <TableCell className="text-sm">{row.medicineName}</TableCell>
              <TableCell className="text-sm capitalize">{row.status.replace(/_/g, " ")}</TableCell>
              <TableCell className="text-sm">{row.administeredQuantity || "—"}</TableCell>
              <TableCell className="text-sm">{row.route || "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}