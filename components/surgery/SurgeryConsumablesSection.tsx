"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useSurgeryCatalogBatches,
  useSurgeryCatalogMedicines,
  useSurgeryConsumables,
  useSurgeryResourceMutations,
} from "@/hooks/surgery/useSurgeryResources";
import type { SurgeryConsumable } from "@/types/surgery.types";
import {
  createClientReferenceId,
  formatSurgeryDateTime,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

type QuantityAction = "issue" | "used" | "return";

export function SurgeryConsumablesSection({
  surgeryId,
  canEdit,
}: {
  surgeryId: string;
  canEdit: boolean;
}) {
  const { data, isLoading, isError, error, refetch } =
    useSurgeryConsumables(surgeryId);
  const mutations = useSurgeryResourceMutations(surgeryId);
  const [addOpen, setAddOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const { data: medicines = [] } = useSurgeryCatalogMedicines(
    catalogSearch,
    addOpen,
  );
  const [itemName, setItemName] = useState("");
  const [medicineId, setMedicineId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [unitOfMeasure, setUnitOfMeasure] = useState("unit");
  const [notes, setNotes] = useState("");
  const { data: batches = [] } = useSurgeryCatalogBatches(medicineId || undefined);

  const [actionTarget, setActionTarget] = useState<SurgeryConsumable | null>(
    null,
  );
  const [actionType, setActionType] = useState<QuantityAction>("issue");
  const [quantity, setQuantity] = useState("1");
  const [actionBatchId, setActionBatchId] = useState("");
  const { data: actionBatches = [] } = useSurgeryCatalogBatches(
    actionTarget?.medicineId || undefined,
  );

  const items = data?.items || [];
  const history = data?.history || [];

  const resetAdd = () => {
    setItemName("");
    setMedicineId("");
    setBatchId("");
    setUnitOfMeasure("unit");
    setNotes("");
    setCatalogSearch("");
  };

  const saveAdd = async () => {
    await mutations.addConsumable.mutateAsync({
      itemName: itemName.trim(),
      medicineId: medicineId || null,
      batchId: batchId || null,
      unitOfMeasure: unitOfMeasure.trim() || "unit",
      notes,
      clientReferenceId: createClientReferenceId("surg-cons"),
    });
    setAddOpen(false);
    resetAdd();
  };

  const runAction = async () => {
    if (!actionTarget) return;
    const qty = Number(quantity);
    const payload = {
      consumableId: actionTarget.id,
      quantity: qty,
      notes: undefined,
      clientReferenceId: createClientReferenceId(`surg-${actionType}`),
    };
    if (actionType === "issue") {
      await mutations.issueConsumable.mutateAsync({
        ...payload,
        batchId: actionBatchId || actionTarget.batchId || undefined,
      });
    } else if (actionType === "used") {
      await mutations.recordConsumableUsed.mutateAsync(payload);
    } else {
      await mutations.returnConsumable.mutateAsync(payload);
    }
    setActionTarget(null);
  };

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Consumables</h3>
          <p className="text-sm text-muted-foreground">
            Record materials first. Stock is issued or returned only through
            explicit inventory actions.
          </p>
        </div>
        {canEdit ? (
          <Button className="rounded-full" onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add material
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load consumables."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No consumables recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border/60 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{item.itemName}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.medicineId ? "Catalogued" : "Non-catalogued"}
                    {item.batchNumber ? ` · Batch ${item.batchNumber}` : ""}
                    {` · ${item.unitOfMeasure}`}
                  </p>
                  <p className="mt-1 text-sm">
                    Issued {item.quantityIssued} · Used {item.quantityUsed} ·
                    Returned {item.quantityReturned}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Recorded {formatSurgeryDateTime(item.recordedAt)}
                  </p>
                  {item.notes ? <p className="mt-1 text-sm">{item.notes}</p> : null}
                </div>
                {canEdit ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        setActionTarget(item);
                        setActionType("issue");
                        setQuantity("1");
                        setActionBatchId(item.batchId || "");
                      }}
                    >
                      Issue
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        setActionTarget(item);
                        setActionType("used");
                        setQuantity("1");
                      }}
                    >
                      Record used
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        setActionTarget(item);
                        setActionType("return");
                        setQuantity("1");
                      }}
                    >
                      Return
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {history.length > 0 ? (
        <div className="mt-6">
          <h4 className="mb-2 text-sm font-medium">Consumption history</h4>
          <div className="space-y-2">
            {history.map((event) => (
              <p key={event.id} className="text-xs text-muted-foreground">
                {formatSurgeryDateTime(event.createdAt)} · {event.action} · qty{" "}
                {event.quantity} · issued {event.quantityIssuedAfter} / used{" "}
                {event.quantityUsedAfter} / returned {event.quantityReturnedAfter}
              </p>
            ))}
          </div>
        </div>
      ) : null}

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) resetAdd();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add consumable</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Catalog search</Label>
              <Input
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Search medicines"
              />
            </div>
            <div className="space-y-2">
              <Label>Catalog medicine (optional)</Label>
              <Select
                value={medicineId || "none"}
                onValueChange={(value) => {
                  if (value === "none") {
                    setMedicineId("");
                    setBatchId("");
                    return;
                  }
                  const medicine = medicines.find((item) => item.id === value);
                  setMedicineId(value);
                  setBatchId("");
                  if (medicine) {
                    setItemName(medicine.name);
                    setUnitOfMeasure(medicine.unitOfMeasure || "unit");
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Non-catalogued material" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Non-catalogued material</SelectItem>
                  {medicines.map((medicine) => (
                    <SelectItem key={medicine.id} value={medicine.id}>
                      {medicine.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {medicineId ? (
              <div className="space-y-2">
                <Label>Batch (optional until issue)</Label>
                <Select
                  value={batchId || "none"}
                  onValueChange={(value) =>
                    setBatchId(value === "none" ? "" : value)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select batch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select later</SelectItem>
                    {batches.map((batch) => (
                      <SelectItem key={batch.id} value={batch.id}>
                        {batch.batchNumber} · {batch.availableQuantity} available
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-2">
              <Label>Item name</Label>
              <Input
                value={itemName}
                onChange={(event) => setItemName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Unit of measurement</Label>
              <Input
                value={unitOfMeasure}
                onChange={(event) => setUnitOfMeasure(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void saveAdd()}
              disabled={!itemName.trim() || mutations.addConsumable.isPending}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => {
          if (!open) setActionTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "issue"
                ? "Issue material"
                : actionType === "used"
                  ? "Record used quantity"
                  : "Return unused quantity"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {actionTarget?.itemName}
            </p>
            {actionType === "issue" && actionTarget?.medicineId ? (
              <div className="space-y-2">
                <Label>Batch</Label>
                <Select
                  value={actionBatchId || undefined}
                  onValueChange={setActionBatchId}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select batch" />
                  </SelectTrigger>
                  <SelectContent>
                    {actionBatches.map((batch) => (
                      <SelectItem key={batch.id} value={batch.id}>
                        {batch.batchNumber} · {batch.availableQuantity} available
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                min="0.001"
                step="0.001"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            <Button onClick={() => void runAction()}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
