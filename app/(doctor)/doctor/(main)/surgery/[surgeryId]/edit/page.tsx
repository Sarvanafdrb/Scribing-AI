"use client";

import { use } from "react";
import { Loader2 } from "lucide-react";
import { DoctorShell } from "@/components/doctor/DoctorShell";
import { SurgeryForm } from "@/components/surgery/SurgeryForm";
import { useAccessControl } from "@/hooks/useAccessControl";
import { useSurgery } from "@/hooks/surgery/useSurgeries";

export default function EditSurgeryPage({
  params,
}: {
  params: Promise<{ surgeryId: string }>;
}) {
  const { surgeryId } = use(params);
  const { canEditSurgery } = useAccessControl();
  const { data: surgery, isLoading, isError, error } = useSurgery(surgeryId);

  if (!canEditSurgery()) {
    return (
      <DoctorShell title="Edit surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          You do not have permission to edit surgeries.
        </div>
      </DoctorShell>
    );
  }

  if (isLoading) {
    return (
      <DoctorShell title="Edit surgery">
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DoctorShell>
    );
  }

  if (isError || !surgery) {
    return (
      <DoctorShell title="Edit surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          {(error as Error)?.message || "Surgery not found."}
        </div>
      </DoctorShell>
    );
  }

  if (surgery.status !== "draft" && surgery.status !== "scheduled") {
    return (
      <DoctorShell title="Edit surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          Surgery details can only be edited while draft or scheduled.
        </div>
      </DoctorShell>
    );
  }

  return (
    <DoctorShell
      title={`Edit ${surgery.surgeryCode}`}
      description="Update scheduling details before the procedure is marked ready."
    >
      <SurgeryForm key={surgery.id} surgery={surgery} />
    </DoctorShell>
  );
}
