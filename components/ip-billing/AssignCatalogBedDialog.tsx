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
import {
  getIpAdmissionApiErrorMessage,
  ipAdmissionBillingService,
} from "@/services/ip-admission-billing.service";
import { invalidateIpAdmissionBillingEncounter } from "@/services/ip-admission-billing.queries";
import { IpCatalogBedPicker } from "@/components/ip-admission/IpCatalogBedPicker";

export function AssignCatalogBedDialog({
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

  const assignMutation = useMutation({
    mutationFn: () =>
      ipAdmissionBillingService.assignCatalogBed(encounterId, { bedId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: invalidateIpAdmissionBillingEncounter(encounterId),
      });
      toast.success("Catalog bed assigned for billing.");
      setBedId("");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(
        getIpAdmissionApiErrorMessage(error, "Could not assign catalog bed."),
      ),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign catalog bed</DialogTitle>
          <DialogDescription>
            Links this admission to ward/room/bed catalog records for room rent.
            Does not change clinical history for encounters already admitted with
            free-text ward/bed only.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <IpCatalogBedPicker value={bedId} onChange={setBedId} enabled={open} />
        </div>
        <DialogFooter>
          <Button
            disabled={!bedId || assignMutation.isPending}
            onClick={() => assignMutation.mutate()}
          >
            {assignMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Assigning…
              </>
            ) : (
              "Assign bed"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}