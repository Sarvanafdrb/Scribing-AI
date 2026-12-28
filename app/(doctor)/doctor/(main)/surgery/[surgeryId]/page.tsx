"use client";

import { use, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DoctorShell } from "@/components/doctor/DoctorShell";
import { SurgeryStatusBadge } from "@/components/surgery/SurgeryStatusBadge";
import { SurgeryTeamSection } from "@/components/surgery/SurgeryTeamSection";
import { SurgeryConsumablesSection } from "@/components/surgery/SurgeryConsumablesSection";
import { SurgeryEquipmentSection } from "@/components/surgery/SurgeryEquipmentSection";
import { SurgeryExecutionSection } from "@/components/surgery/SurgeryExecutionSection";
import { SurgeryVitalsSection } from "@/components/surgery/SurgeryVitalsSection";
import { SurgeryDocumentationSection } from "@/components/surgery/SurgeryDocumentationSection";
import { SurgeryAttachmentsSection } from "@/components/surgery/SurgeryAttachmentsSection";
import { useAccessControl } from "@/hooks/useAccessControl";
import { useSurgery } from "@/hooks/surgery/useSurgeries";
import { useSurgeryMutations } from "@/hooks/surgery/useSurgeryMutations";
import type { SurgeryStatus } from "@/types/surgery.types";
import {
  ANAESTHESIA_TYPE_LABELS,
  canMutateSurgeryDocumentation,
  canMutateSurgeryExecution,
  formatSurgeryDateTime,
  isDoctorCapableSurgeryUser,
  SURGERY_CATEGORY_LABELS,
  SURGERY_STATUS_LABELS,
  SURGERY_TYPE_LABELS,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

export default function SurgeryDetailsPage({
  params,
}: {
  params: Promise<{ surgeryId: string }>;
}) {
  const { surgeryId } = use(params);
  const { canViewSurgery, canEditSurgery, isSuperAdmin, user, currentUserId } =
    useAccessControl();
  const { data: surgery, isLoading, isError, error, refetch } =
    useSurgery(surgeryId);
  const { changeStatus } = useSurgeryMutations();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");

  if (!canViewSurgery()) {
    return (
      <DoctorShell title="Surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          You do not have permission to view surgeries.
        </div>
      </DoctorShell>
    );
  }

  if (isLoading) {
    return (
      <DoctorShell title="Surgery">
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DoctorShell>
    );
  }

  if (isError || !surgery) {
    return (
      <DoctorShell title="Surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          {(error as Error)?.message || "Surgery not found."}
          <Button className="mt-4" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      </DoctorShell>
    );
  }

  const canMutateResources =
    canEditSurgery() &&
    surgery.status !== "finalized" &&
    surgery.status !== "cancelled";
  const canEditExecution =
    canEditSurgery() && canMutateSurgeryExecution(surgery.status);
  const canEditIdentity =
    canEditSurgery() &&
    (surgery.status === "draft" || surgery.status === "scheduled");
  const canEditDocumentation =
    canEditSurgery() && canMutateSurgeryDocumentation(surgery.status);
  const canConfirmDocumentation =
    canEditDocumentation &&
    isDoctorCapableSurgeryUser({
      isSuperAdmin,
      roleName: user?.roleName || user?.role?.name,
      currentUserId,
      primarySurgeonId: surgery.primarySurgeonId,
    });

  const applyStatus = async (status: SurgeryStatus) => {
    if (status === "cancelled") {
      setCancelOpen(true);
      return;
    }
    await changeStatus.mutateAsync({ id: surgery.id, status });
  };

  return (
    <DoctorShell
      title={surgery.surgeryName}
      description={`${surgery.surgeryCode} · ${surgery.patientSnapshot.fullName}`}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/doctor/surgery">Back to list</Link>
          </Button>
          {canEditIdentity ? (
            <Button asChild variant="outline" className="rounded-full">
              <Link href={`/doctor/surgery/${surgery.id}/edit`}>Edit</Link>
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-6">
        <div className={healthcareSolid.section}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <SurgeryStatusBadge status={surgery.status} />
            {canEditSurgery() ? (
              <div className="flex flex-wrap gap-2">
                {surgery.allowedNextStatuses.map((status) => (
                  <Button
                    key={status}
                    variant={status === "cancelled" ? "outline" : "default"}
                    className="rounded-full"
                    disabled={changeStatus.isPending}
                    onClick={() => void applyStatus(status)}
                  >
                    {SURGERY_STATUS_LABELS[status]}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Patient</p>
              <p className="font-medium">{surgery.patientSnapshot.fullName}</p>
              <p className="text-sm text-muted-foreground">
                {surgery.patientSnapshot.patientCode} ·{" "}
                {surgery.patientSnapshot.gender}
                {surgery.patientSnapshot.age
                  ? ` · ${surgery.patientSnapshot.age} yrs`
                  : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">IP admission</p>
              <p className="font-medium">
                {surgery.admissionSnapshot.encounterCode}
              </p>
              <p className="text-sm text-muted-foreground">
                {surgery.admissionSnapshot.ward} / {surgery.admissionSnapshot.bed}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Primary surgeon</p>
              <p className="font-medium">
                {surgery.primarySurgeon?.fullName || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Anaesthesiologist</p>
              <p className="font-medium">
                {surgery.anaesthesiologist?.fullName || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Operating room</p>
              <p className="font-medium">{surgery.operatingRoom}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Scheduled</p>
              <p className="font-medium">
                {formatSurgeryDateTime(surgery.scheduledStartAt)} –{" "}
                {formatSurgeryDateTime(surgery.scheduledEndAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Type / category</p>
              <p className="font-medium capitalize">
                {SURGERY_TYPE_LABELS[
                  surgery.surgeryType as keyof typeof SURGERY_TYPE_LABELS
                ] || surgery.surgeryType}{" "}
                · {SURGERY_CATEGORY_LABELS[surgery.category]}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Anaesthesia</p>
              <p className="font-medium">
                {ANAESTHESIA_TYPE_LABELS[surgery.anaesthesiaType]}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">
                Pre-operative diagnosis
              </p>
              <p className="text-sm">{surgery.preOperativeDiagnosis}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Planned procedure</p>
              <p className="text-sm">{surgery.plannedProcedure}</p>
            </div>
          </div>
          {surgery.cancellationReason ? (
            <p className="mt-4 text-sm text-destructive">
              Cancelled: {surgery.cancellationReason}
            </p>
          ) : null}
        </div>

        <Tabs defaultValue="team">
          <TabsList className="flex h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="team">Surgical Team</TabsTrigger>
            <TabsTrigger value="consumables">Consumables</TabsTrigger>
            <TabsTrigger value="equipment">Equipment</TabsTrigger>
            <TabsTrigger value="execution">Execution</TabsTrigger>
            <TabsTrigger value="documentation">Documentation</TabsTrigger>
          </TabsList>
          <TabsContent value="team">
            <SurgeryTeamSection
              surgeryId={surgery.id}
              canEdit={canMutateResources}
            />
          </TabsContent>
          <TabsContent value="consumables">
            <SurgeryConsumablesSection
              surgeryId={surgery.id}
              canEdit={canMutateResources}
            />
          </TabsContent>
          <TabsContent value="equipment">
            <SurgeryEquipmentSection
              surgeryId={surgery.id}
              canEdit={canMutateResources}
            />
          </TabsContent>
          <TabsContent value="execution" className="space-y-6">
            <SurgeryExecutionSection
              surgeryId={surgery.id}
              canEdit={canEditExecution}
            />
            <SurgeryVitalsSection
              surgeryId={surgery.id}
              canEdit={canEditExecution}
            />
          </TabsContent>
          <TabsContent value="documentation" className="space-y-6">
            <SurgeryDocumentationSection
              surgeryId={surgery.id}
              canEdit={canEditDocumentation}
              canConfirm={canConfirmDocumentation}
            />
            <SurgeryAttachmentsSection
              surgeryId={surgery.id}
              canEdit={canEditDocumentation}
            />
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel surgery</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cancellationReason">Cancellation reason</Label>
            <Input
              id="cancellationReason"
              value={cancellationReason}
              onChange={(event) => setCancellationReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Keep surgery
            </Button>
            <Button
              disabled={!cancellationReason.trim() || changeStatus.isPending}
              onClick={() => {
                void changeStatus
                  .mutateAsync({
                    id: surgery.id,
                    status: "cancelled",
                    cancellationReason: cancellationReason.trim(),
                  })
                  .then(() => {
                    setCancelOpen(false);
                    setCancellationReason("");
                  });
              }}
            >
              Cancel surgery
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DoctorShell>
  );
}
