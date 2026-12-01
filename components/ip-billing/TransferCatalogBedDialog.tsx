"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getIpAdmissionApiErrorMessage,
  ipAdmissionBillingService,
} from "@/services/ip-admission-billing.service";
import { invalidateIpAdmissionBillingEncounter } from "@/services/ip-admission-billing.queries";
import { IpCatalogBedPicker } from "@/components/ip-admission/IpCatalogBedPicker";

export function TransferCatalogBedDialog({
  encounterId,
  open,
  onOpenChange,
}: {
  encounterId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [bedId, setBedId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  const transferMutation = useMutation({
    mutationFn: () =>
      ipAdmissionBillingService.transferCatalogBed(encounterId, {
        bedId,
        transferReason: transferReason.trim() || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: invalidateIpAdmissionBillingEncounter(encounterId),
      });
      toast.success("Bed transfer recorded.");
      setBedId("");
      setTransferReason("");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(
        getIpAdmissionApiErrorMessage(error, "Could not transfer bed."),
      ),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer to another bed</DialogTitle>
          <DialogDescription>
            Closes the current catalog allocation and opens a new one with a
            fresh tariff snapshot. Prior allocation history is preserved for
            room rent.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <IpCatalogBedPicker value={bedId} onChange={setBedId} enabled={open} />
          <div>
            <Label htmlFor="transfer-reason">Reason (optional)</Label>
            <Input
              id="transfer-reason"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="e.g. clinical need"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!bedId || transferMutation.isPending}
            onClick={() => transferMutation.mutate()}
          >
            {transferMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Transferring…
              </>
            ) : (
              "Confirm transfer"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}