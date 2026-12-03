"use client";

import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { IpMedicineOrder } from "@/types/ip-medicine-billing.types";
import { formatPaiseAsInr } from "@/utils/ip-money.utils";
import {
  formatIpMedicineOrderHeading,
  medicineLineLabel,
  sortIpMedicineOrdersChronological,
} from "@/utils/ip-medicine-order-display.utils";

type IpMedicineOrdersByRoundPanelProps = {
  orders: IpMedicineOrder[] | undefined;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  onRetry?: () => void;
  lineAction?: (input: {
    order: IpMedicineOrder;
    lineId: string;
  }) => ReactNode;
};

export function IpMedicineOrdersByRoundPanel({
  orders,
  isLoading,
  isError,
  errorMessage,
  emptyMessage = "No medicine orders for this admission yet.",
  onRetry,
  lineAction,
}: IpMedicineOrdersByRoundPanelProps) {
  const sorted = sortIpMedicineOrdersChronological(orders);

  if (isLoading) {
    return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
  }

  if (isError) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-destructive">{errorMessage}</p>
        {onRetry ? (
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }

  if (!sorted.length) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-6">
      {sorted.map((order, index) => (
        <div
          key={order.id}
          className="rounded-xl border border-border/80 bg-muted/20 p-3 sm:p-4"
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {formatIpMedicineOrderHeading(order, index)}
            </h3>
            <Badge variant="secondary" className="capitalize">
              {order.status}
            </Badge>
            {order.roundType ? (
              <span className="text-xs text-muted-foreground capitalize">
                {order.roundType} round
              </span>
            ) : null}
          </div>
          <div className="overflow-x-auto -mx-1 px-1">
            <Table className="min-w-[720px] bg-background">
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Instructions</TableHead>
                  <TableHead>Ordered</TableHead>
                  <TableHead>Dispensed</TableHead>
                  <TableHead>Remaining</TableHead>
                  <TableHead>Unit price</TableHead>
                  {lineAction ? (
                    <TableHead className="text-right">Action</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(order.lines ?? []).map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">
                      {medicineLineLabel(line)}
                      <div className="text-xs text-muted-foreground">
                        {line.unitOfMeasure}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm max-w-[200px]">
                      {line.instructions?.trim() || "—"}
                    </TableCell>
                    <TableCell>{line.authorizedQuantity}</TableCell>
                    <TableCell>{line.dispensedQuantity}</TableCell>
                    <TableCell>{line.remainingQuantity}</TableCell>
                    <TableCell>{formatPaiseAsInr(line.unitPricePaise)}</TableCell>
                    {lineAction ? (
                      <TableCell className="text-right">
                        {lineAction({ order, lineId: line.id })}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ))}
    </div>
  );
}