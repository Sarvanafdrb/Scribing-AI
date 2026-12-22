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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  useSurgeryEquipment,
  useSurgeryResourceMutations,
} from "@/hooks/surgery/useSurgeryResources";
import {
  SURGERY_EQUIPMENT_CONDITIONS,
  type SurgeryEquipmentCondition,
  type SurgeryEquipmentUsage,
} from "@/types/surgery.types";
import {
  formatSurgeryDateTime,
  fromDateTimeLocalInput,
  SURGERY_EQUIPMENT_CONDITION_LABELS,
  toDateTimeLocalInput,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

const emptyDraft = {
  equipmentName: "",
  identificationNumber: "",
  usageStartAt: "",
  usageEndAt: "",
  condition: "good" as SurgeryEquipmentCondition,
  notes: "",
};

export function SurgeryEquipmentSection({
  surgeryId,
  canEdit,
}: {
  surgeryId: string;
  canEdit: boolean;
}) {
  const { data: records = [], isLoading, isError, error, refetch } =
    useSurgeryEquipment(surgeryId);
  const mutations = useSurgeryResourceMutations(surgeryId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SurgeryEquipmentUsage | null>(null);
  const [removing, setRemoving] = useState<SurgeryEquipmentUsage | null>(null);
  const [draft, setDraft] = useState(emptyDraft);

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setOpen(true);
  };

  const openEdit = (record: SurgeryEquipmentUsage) => {
    setEditing(record);
    setDraft({
      equipmentName: record.equipmentName,
      identificationNumber: record.identificationNumber || "",
      usageStartAt: toDateTimeLocalInput(record.usageStartAt),
      usageEndAt: toDateTimeLocalInput(record.usageEndAt),
      condition: record.condition,
      notes: record.notes || "",
    });
    setOpen(true);
  };

  const save = async () => {
    const payload = {
      equipmentName: draft.equipmentName.trim(),
      identificationNumber: draft.identificationNumber.trim(),
      usageStartAt: fromDateTimeLocalInput(draft.usageStartAt),
      usageEndAt: fromDateTimeLocalInput(draft.usageEndAt),
      condition: draft.condition,
      notes: draft.notes,
    };
    if (editing) {
      await mutations.updateEquipment.mutateAsync({
        equipmentId: editing.id,
        data: payload,
      });
    } else {
      await mutations.addEquipment.mutateAsync(payload);
    }
    setOpen(false);
  };

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Equipment</h3>
          <p className="text-sm text-muted-foreground">
            Record OT equipment used during this surgery. Asset master records
            are not required.
          </p>
        </div>
        {canEdit ? (
          <Button className="rounded-full" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add equipment
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load equipment usage."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : records.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No equipment usage recorded yet.
        </p>
      ) : (
        <div className="space-y-3">
          {records.map((record) => (
            <div
              key={record.id}
              className="rounded-2xl border border-border/60 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{record.equipmentName}</p>
                  <p className="text-sm text-muted-foreground">
                    {record.identificationNumber
                      ? `ID ${record.identificationNumber} · `
                      : ""}
                    {SURGERY_EQUIPMENT_CONDITION_LABELS[record.condition]}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatSurgeryDateTime(record.usageStartAt)} –{" "}
                    {formatSurgeryDateTime(record.usageEndAt)}
                  </p>
                  {record.notes ? (
                    <p className="mt-1 text-sm">{record.notes}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={record.isActive ? "default" : "outline"}>
                    {record.isActive ? "Active" : "Historical"}
                  </Badge>
                  {canEdit && record.isActive ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => openEdit(record)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setRemoving(record)}
                      >
                        Remove
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit equipment usage" : "Add equipment usage"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Equipment name</Label>
              <Input
                value={draft.equipmentName}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    equipmentName: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Identification number (optional)</Label>
              <Input
                value={draft.identificationNumber}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    identificationNumber: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Usage start</Label>
                <Input
                  type="datetime-local"
                  value={draft.usageStartAt}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      usageStartAt: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Usage end</Label>
                <Input
                  type="datetime-local"
                  value={draft.usageEndAt}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      usageEndAt: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Condition</Label>
              <Select
                value={draft.condition}
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    condition: value as SurgeryEquipmentCondition,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SURGERY_EQUIPMENT_CONDITIONS.map((condition) => (
                    <SelectItem key={condition} value={condition}>
                      {SURGERY_EQUIPMENT_CONDITION_LABELS[condition]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={draft.notes}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void save()}
              disabled={!draft.equipmentName.trim()}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(removing)}
        onOpenChange={(next) => {
          if (!next) setRemoving(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove equipment record?</AlertDialogTitle>
            <AlertDialogDescription>
              The usage record will be kept as history on this surgery.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) {
                  void mutations.removeEquipment.mutateAsync(removing.id);
                }
                setRemoving(null);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
