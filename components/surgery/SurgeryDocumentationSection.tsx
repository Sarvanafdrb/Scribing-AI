"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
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
  useSurgeryDocumentation,
  useSurgeryDocumentationMutations,
} from "@/hooks/surgery/useSurgeryDocumentation";
import type {
  SurgeryDocumentation,
  UpdateSurgeryDocumentationData,
} from "@/types/surgery.types";
import {
  formatSurgeryDateTime,
  getMissingSurgeryDocumentationFields,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

const TEXT_FIELDS: Array<{
  key: keyof UpdateSurgeryDocumentationData;
  label: string;
  rows?: number;
}> = [
  { key: "preOperativeDiagnosis", label: "Pre-operative diagnosis" },
  { key: "postOperativeDiagnosis", label: "Post-operative diagnosis" },
  { key: "procedurePerformed", label: "Surgery/procedure performed" },
  { key: "indicationForSurgery", label: "Indication for surgery" },
  { key: "operativeFindings", label: "Operative findings", rows: 4 },
  { key: "procedureDescription", label: "Procedure description", rows: 4 },
  { key: "anaesthesiaDetails", label: "Anaesthesia details" },
  { key: "surgeonAndTeamDetails", label: "Surgeon and supporting team details" },
  { key: "materialsAndEquipmentUsed", label: "Materials and equipment used" },
  { key: "complications", label: "Complications" },
  { key: "postOperativeCondition", label: "Post-operative condition" },
  { key: "postOperativeInstructions", label: "Post-operative instructions" },
  { key: "additionalClinicalNotes", label: "Additional clinical notes" },
  { key: "caseSummary", label: "Case summary", rows: 4 },
];

const formFromDocumentation = (
  data: SurgeryDocumentation,
): UpdateSurgeryDocumentationData => ({
  preOperativeDiagnosis: data.preOperativeDiagnosis || "",
  postOperativeDiagnosis: data.postOperativeDiagnosis || "",
  procedurePerformed: data.procedurePerformed || "",
  indicationForSurgery: data.indicationForSurgery || "",
  operativeFindings: data.operativeFindings || "",
  procedureDescription: data.procedureDescription || "",
  anaesthesiaDetails: data.anaesthesiaDetails || "",
  surgeonAndTeamDetails: data.surgeonAndTeamDetails || "",
  materialsAndEquipmentUsed: data.materialsAndEquipmentUsed || "",
  bloodUnitsUsed: data.bloodUnitsUsed ?? null,
  complications: data.complications || "",
  postOperativeCondition: data.postOperativeCondition || "",
  postOperativeInstructions: data.postOperativeInstructions || "",
  additionalClinicalNotes: data.additionalClinicalNotes || "",
  caseSummary: data.caseSummary || "",
});

function SurgeryDocumentationForm({
  surgeryId,
  data,
  canEdit,
  canConfirm,
}: {
  surgeryId: string;
  data: SurgeryDocumentation;
  canEdit: boolean;
  canConfirm: boolean;
}) {
  const { saveDraft, confirmDocumentation } =
    useSurgeryDocumentationMutations(surgeryId);
  const [form, setForm] = useState<UpdateSurgeryDocumentationData>(() =>
    formFromDocumentation(data),
  );
  const [bloodUnits, setBloodUnits] = useState(() =>
    data.bloodUnitsUsed == null ? "" : String(data.bloodUnitsUsed),
  );
  const [formError, setFormError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const confirmed = data.documentationStatus === "confirmed";
  const editable = canEdit && !confirmed;

  const payload = useMemo(
    () => ({
      ...form,
      bloodUnitsUsed:
        bloodUnits.trim() === "" ? null : Number(bloodUnits.trim()),
    }),
    [bloodUnits, form],
  );

  const save = async () => {
    setFormError("");
    if (
      payload.bloodUnitsUsed != null &&
      (!Number.isFinite(payload.bloodUnitsUsed) || payload.bloodUnitsUsed < 0)
    ) {
      setFormError("Blood units used must be zero or greater.");
      return;
    }
    await saveDraft.mutateAsync(payload);
  };

  const confirm = async () => {
    setFormError("");
    const missing = getMissingSurgeryDocumentationFields({
      ...data,
      ...payload,
    });
    if (missing.length > 0) {
      setFormError(`Complete required fields before confirmation: ${missing.join(", ")}`);
      return;
    }
    if (editable) {
      await saveDraft.mutateAsync(payload);
    }
    await confirmDocumentation.mutateAsync();
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Documentation status</p>
          <p className="font-medium capitalize">{data.documentationStatus}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Created by</p>
          <p className="font-medium">{data.createdBy?.name || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Last updated by</p>
          <p className="font-medium">{data.updatedBy?.name || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Confirmed by</p>
          <p className="font-medium">{data.confirmedBy?.name || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Confirmation date/time</p>
          <p className="font-medium">{formatSurgeryDateTime(data.confirmedAt)}</p>
        </div>
      </div>

      {TEXT_FIELDS.map((field) => (
        <div key={field.key} className="space-y-2">
          <Label htmlFor={field.key}>{field.label}</Label>
          <Textarea
            id={field.key}
            rows={field.rows || 3}
            value={String(form[field.key] || "")}
            disabled={!editable}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                [field.key]: event.target.value,
              }))
            }
          />
        </div>
      ))}

      <div className="space-y-2">
        <Label htmlFor="documentationBloodUnits">Blood units used</Label>
        <Input
          id="documentationBloodUnits"
          type="number"
          min="0"
          step="1"
          value={bloodUnits}
          disabled={!editable}
          onChange={(event) => setBloodUnits(event.target.value)}
        />
      </div>

      {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => setPreviewOpen(true)}
        >
          Preview documentation
        </Button>
        {editable ? (
          <Button
            className="rounded-full"
            disabled={saveDraft.isPending}
            onClick={() => void save()}
          >
            {saveDraft.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            {data.persisted ? "Save draft" : "Save draft"}
          </Button>
        ) : null}
        {canConfirm && !confirmed ? (
          <Button
            className="rounded-full"
            disabled={
              confirmDocumentation.isPending ||
              saveDraft.isPending ||
              (data.surgeryStatus !== "completed_pending_documentation" &&
                data.surgeryStatus !== "pending_doctor_approval")
            }
            onClick={() => void confirm()}
          >
            {confirmDocumentation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Confirm documentation
          </Button>
        ) : null}
      </div>

      {confirmed ? (
        <p className="text-sm text-muted-foreground">
          Confirmed operative documentation is locked. A formal amendment
          workflow is required before further edits.
        </p>
      ) : !canEdit ? (
        <p className="text-sm text-muted-foreground">
          Documentation cannot be changed for this surgery.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Save a reviewed draft first. Confirmation does not finalize the
          surgery.
        </p>
      )}

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Operative documentation preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {TEXT_FIELDS.map((field) => (
              <div key={field.key}>
                <p className="text-xs text-muted-foreground">{field.label}</p>
                <p className="whitespace-pre-wrap text-sm">
                  {String(payload[field.key] || "—")}
                </p>
              </div>
            ))}
            <div>
              <p className="text-xs text-muted-foreground">Blood units used</p>
              <p className="text-sm">
                {payload.bloodUnitsUsed == null ? "—" : payload.bloodUnitsUsed}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SurgeryDocumentationSection({
  surgeryId,
  canEdit,
  canConfirm,
}: {
  surgeryId: string;
  canEdit: boolean;
  canConfirm: boolean;
}) {
  const { data, isLoading, isError, error, refetch } =
    useSurgeryDocumentation(surgeryId);

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold">Operative Documentation</h3>
        <p className="text-sm text-muted-foreground">
          Record structured operative notes from existing surgery and execution
          details. AI-generated text is never confirmed automatically.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load documentation."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : data ? (
        <SurgeryDocumentationForm
          key={[
            data.id || "new",
            data.documentationStatus,
            data.updatedAt || "",
            data.confirmedAt || "",
          ].join("|")}
          surgeryId={surgeryId}
          data={data}
          canEdit={canEdit}
          canConfirm={canConfirm}
        />
      ) : null}
    </div>
  );
}
