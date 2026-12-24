"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useSurgeryExecution,
  useSurgeryExecutionMutations,
} from "@/hooks/surgery/useSurgeryExecution";
import type { SurgeryExecution } from "@/types/surgery.types";
import {
  formatSurgeryDurationMinutes,
  fromDateTimeLocalInput,
  isActualEndAfterStart,
  toDateTimeLocalInput,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

function SurgeryExecutionForm({
  surgeryId,
  data,
  canEdit,
}: {
  surgeryId: string;
  data: SurgeryExecution;
  canEdit: boolean;
}) {
  const { updateExecution } = useSurgeryExecutionMutations(surgeryId);
  const [actualStartAt, setActualStartAt] = useState(() =>
    toDateTimeLocalInput(data.actualStartAt),
  );
  const [actualEndAt, setActualEndAt] = useState(() =>
    toDateTimeLocalInput(data.actualEndAt),
  );
  const [bloodUnitsUsed, setBloodUnitsUsed] = useState(() =>
    data.bloodUnitsUsed == null ? "" : String(data.bloodUnitsUsed),
  );
  const [complications, setComplications] = useState(data.complications || "");
  const [executionNotes, setExecutionNotes] = useState(data.executionNotes || "");
  const [formError, setFormError] = useState("");

  const save = async () => {
    setFormError("");
    const startIso = fromDateTimeLocalInput(actualStartAt) || null;
    const endIso = fromDateTimeLocalInput(actualEndAt) || null;
    if (!isActualEndAfterStart(startIso, endIso)) {
      setFormError("Actual end time must be later than the actual start time.");
      return;
    }
    const units = bloodUnitsUsed.trim() === "" ? null : Number(bloodUnitsUsed);
    if (units != null && (!Number.isFinite(units) || units < 0)) {
      setFormError("Blood units used must be zero or greater.");
      return;
    }
    await updateExecution.mutateAsync({
      actualStartAt: startIso,
      actualEndAt: endIso,
      bloodUnitsUsed: units,
      complications,
      executionNotes,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="actualStartAt">Actual start time</Label>
          <Input
            id="actualStartAt"
            type="datetime-local"
            value={actualStartAt}
            disabled={!canEdit}
            onChange={(event) => setActualStartAt(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="actualEndAt">Actual end time</Label>
          <Input
            id="actualEndAt"
            type="datetime-local"
            value={actualEndAt}
            disabled={!canEdit}
            onChange={(event) => setActualEndAt(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Surgery duration</Label>
          <p className="rounded-md border border-border/60 px-3 py-2 text-sm">
            {formatSurgeryDurationMinutes(data.actualDurationMinutes)}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bloodUnitsUsed">Blood units used</Label>
          <Input
            id="bloodUnitsUsed"
            type="number"
            min="0"
            step="1"
            value={bloodUnitsUsed}
            disabled={!canEdit}
            onChange={(event) => setBloodUnitsUsed(event.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="complications">Complications</Label>
        <Textarea
          id="complications"
          value={complications}
          disabled={!canEdit}
          onChange={(event) => setComplications(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="executionNotes">Execution notes</Label>
        <Textarea
          id="executionNotes"
          value={executionNotes}
          disabled={!canEdit}
          onChange={(event) => setExecutionNotes(event.target.value)}
        />
      </div>
      {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
      {canEdit ? (
        <Button
          className="rounded-full"
          onClick={() => void save()}
          disabled={updateExecution.isPending}
        >
          {updateExecution.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Save execution details
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Execution details are locked for this surgery.
        </p>
      )}
    </div>
  );
}

export function SurgeryExecutionSection({
  surgeryId,
  canEdit,
}: {
  surgeryId: string;
  canEdit: boolean;
}) {
  const { data, isLoading, isError, error, refetch } =
    useSurgeryExecution(surgeryId);

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold">Surgery Execution</h3>
        <p className="text-sm text-muted-foreground">
          Record actual theatre times, blood use, complications, and notes.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load execution details."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : data ? (
        <SurgeryExecutionForm
          key={[
            data.actualStartAt || "",
            data.actualEndAt || "",
            data.actualDurationMinutes ?? "",
            data.bloodUnitsUsed ?? "",
            data.complications || "",
            data.executionNotes || "",
          ].join("|")}
          surgeryId={surgeryId}
          data={data}
          canEdit={canEdit}
        />
      ) : null}
    </div>
  );
}
