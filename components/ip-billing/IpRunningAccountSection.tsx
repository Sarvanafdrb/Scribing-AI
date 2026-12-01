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
import { Badge } from "@/components/ui/badge";
import { ipAdmissionBillingService } from "@/services/ip-admission-billing.service";
import { ipAdmissionBillingKeys } from "@/services/ip-admission-billing.queries";
import { formatPaiseAsInr } from "@/utils/ip-money.utils";

export function IpRunningAccountSection({ encounterId }: { encounterId: string }) {
  const query = useQuery({
    queryKey: ipAdmissionBillingKeys.runningAccount(encounterId),
    queryFn: () => ipAdmissionBillingService.getRunningAccount(encounterId),
    staleTime: 15_000,
  });

  if (query.isLoading) {
    return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
  }
  if (query.isError || !query.data) {
    return (
      <p className="text-sm text-destructive">
        Unable to load itemized running account.
      </p>
    );
  }

  const data = query.data;

  return (
    <section className="glass rounded-3xl p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Running account (itemized)</h2>
        {data.pendingSettlement ? (
          <Badge variant="destructive">Pending settlement</Badge>
        ) : null}
        {data.admission.financialStatementFinalized ? (
          <Badge variant="secondary">Statement finalized</Badge>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        Totals in the summary above come from the same consolidated ledger engine.
        This table lists auditable source lines only — do not recompute balances here.
      </p>
      {data.admission.billingWarnings?.length ? (
        <ul className="text-sm text-amber-700 dark:text-amber-400 list-disc pl-5">
          {data.admission.billingWarnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
      <div className="overflow-x-auto max-h-[420px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.itemizedLines.map((line) => (
              <TableRow key={`${line.sourceType}-${line.id}`}>
                <TableCell className="whitespace-nowrap text-xs">
                  {new Date(line.chargeDate).toLocaleString()}
                </TableCell>
                <TableCell className="text-xs">{line.category}</TableCell>
                <TableCell className="text-sm max-w-[240px] truncate">
                  {line.description}
                </TableCell>
                <TableCell className="text-right tabular-nums text-sm">
                  {formatPaiseAsInr(line.amountPaise)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}