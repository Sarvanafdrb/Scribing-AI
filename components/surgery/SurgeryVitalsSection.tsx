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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useSurgeryExecutionMutations,
  useSurgeryVitals,
} from "@/hooks/surgery/useSurgeryExecution";
import type { SurgeryVitalReading } from "@/types/surgery.types";
import {
  formatSurgeryDateTime,
  fromDateTimeLocalInput,
  hasInvalidSurgeryVitalInput,
  hasSurgeryVitalValue,
  toDateTimeLocalInput,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

const emptyDraft = {
  recordedAt: "",
  temperature: "",
  systolic: "",
  diastolic: "",
  heartRate: "",
  spo2: "",
  weight: "",
  respiratoryRate: "",
  notes: "",
};

const toOptionalNumber = (value: string) => {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatBp = (reading: SurgeryVitalReading) => {
  const systolic = reading.vitals?.bloodPressure?.systolic;
  const diastolic = reading.vitals?.bloodPressure?.diastolic;
  if (systolic == null && diastolic == null) return "—";
  return `${systolic ?? "—"}/${diastolic ?? "—"}`;
};

export function SurgeryVitalsSection({
  surgeryId,
  canEdit,
}: {
  surgeryId: string;
  canEdit: boolean;
}) {
  const { data: readings = [], isLoading, isError, error, refetch } =
    useSurgeryVitals(surgeryId);
  const mutations = useSurgeryExecutionMutations(surgeryId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SurgeryVitalReading | null>(null);
  const [removing, setRemoving] = useState<SurgeryVitalReading | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [formError, setFormError] = useState("");

  const openCreate = () => {
    setEditing(null);
    setDraft({
      ...emptyDraft,
      recordedAt: toDateTimeLocalInput(new Date().toISOString()),
    });
    setFormError("");
    setOpen(true);
  };

  const openEdit = (reading: SurgeryVitalReading) => {
    setEditing(reading);
    setDraft({
      recordedAt: toDateTimeLocalInput(reading.recordedAt),
      temperature:
        reading.vitals?.temperature == null
          ? ""
          : String(reading.vitals.temperature),
      systolic:
        reading.vitals?.bloodPressure?.systolic == null
          ? ""
          : String(reading.vitals.bloodPressure.systolic),
      diastolic:
        reading.vitals?.bloodPressure?.diastolic == null
          ? ""
          : String(reading.vitals.bloodPressure.diastolic),
      heartRate:
        reading.vitals?.heartRate == null ? "" : String(reading.vitals.heartRate),
      spo2: reading.vitals?.spo2 == null ? "" : String(reading.vitals.spo2),
      weight:
        reading.vitals?.weight == null ? "" : String(reading.vitals.weight),
      respiratoryRate:
        reading.respiratoryRate == null ? "" : String(reading.respiratoryRate),
      notes: reading.notes || "",
    });
    setFormError("");
    setOpen(true);
  };

  const save = async () => {
    if (hasInvalidSurgeryVitalInput(draft)) {
      setFormError("Vital signs must be valid numbers.");
      return;
    }
    if (!hasSurgeryVitalValue(draft)) {
      setFormError("Enter at least one vital sign.");
      return;
    }
    const payload = {
      recordedAt: fromDateTimeLocalInput(draft.recordedAt) || null,
      vitals: {
        temperature: toOptionalNumber(draft.temperature),
        heartRate: toOptionalNumber(draft.heartRate),
        spo2: toOptionalNumber(draft.spo2),
        weight: toOptionalNumber(draft.weight),
        bloodPressure: {
          systolic: toOptionalNumber(draft.systolic),
          diastolic: toOptionalNumber(draft.diastolic),
        },
      },
      respiratoryRate: toOptionalNumber(draft.respiratoryRate),
      notes: draft.notes,
    };
    if (editing) {
      await mutations.updateVital.mutateAsync({
        vitalId: editing.id,
        data: payload,
      });
    } else {
      await mutations.addVital.mutateAsync(payload);
    }
    setOpen(false);
  };

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Intra-operative vitals</h3>
          <p className="text-sm text-muted-foreground">
            Record patient monitoring during the procedure.
          </p>
        </div>
        {canEdit ? (
          <Button className="rounded-full" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Record vitals
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load vital readings."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : readings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No intra-operative vitals recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recorded</TableHead>
                <TableHead>Temp</TableHead>
                <TableHead>BP</TableHead>
                <TableHead>HR</TableHead>
                <TableHead>SpO₂</TableHead>
                <TableHead>RR</TableHead>
                <TableHead>Weight</TableHead>
                <TableHead>Recorded by</TableHead>
                <TableHead>Notes</TableHead>
                {canEdit ? <TableHead>Actions</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {readings.map((reading) => (
                <TableRow key={reading.id}>
                  <TableCell className="whitespace-nowrap text-xs">
                    {formatSurgeryDateTime(reading.recordedAt)}
                  </TableCell>
                  <TableCell>{reading.vitals?.temperature ?? "—"}</TableCell>
                  <TableCell>{formatBp(reading)}</TableCell>
                  <TableCell>{reading.vitals?.heartRate ?? "—"}</TableCell>
                  <TableCell>{reading.vitals?.spo2 ?? "—"}</TableCell>
                  <TableCell>{reading.respiratoryRate ?? "—"}</TableCell>
                  <TableCell>{reading.vitals?.weight ?? "—"}</TableCell>
                  <TableCell>{reading.recordedBy?.fullName || "—"}</TableCell>
                  <TableCell className="max-w-[180px] truncate">
                    {reading.notes || "—"}
                  </TableCell>
                  {canEdit ? (
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => openEdit(reading)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => setRemoving(reading)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit vital reading" : "Record vital reading"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Recorded at</Label>
              <Input
                type="datetime-local"
                value={draft.recordedAt}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    recordedAt: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Temperature</Label>
              <Input
                type="number"
                value={draft.temperature}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    temperature: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Heart rate</Label>
              <Input
                type="number"
                value={draft.heartRate}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    heartRate: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Systolic BP</Label>
              <Input
                type="number"
                value={draft.systolic}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    systolic: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Diastolic BP</Label>
              <Input
                type="number"
                value={draft.diastolic}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    diastolic: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>SpO₂</Label>
              <Input
                type="number"
                value={draft.spo2}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    spo2: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Respiratory rate</Label>
              <Input
                type="number"
                value={draft.respiratoryRate}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    respiratoryRate: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Weight</Label>
              <Input
                type="number"
                value={draft.weight}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    weight: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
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
          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void save()}
              disabled={
                mutations.addVital.isPending || mutations.updateVital.isPending
              }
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
            <AlertDialogTitle>Delete vital reading?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the selected intra-operative vital reading from the
              surgery record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) {
                  void mutations.deleteVital.mutateAsync(removing.id);
                }
                setRemoving(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
