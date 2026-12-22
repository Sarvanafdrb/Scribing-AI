"use client";

import { DoctorShell } from "@/components/doctor/DoctorShell";
import { SurgeryForm } from "@/components/surgery/SurgeryForm";
import { useAccessControl } from "@/hooks/useAccessControl";

export default function NewSurgeryPage() {
  const { canCreateSurgery } = useAccessControl();

  if (!canCreateSurgery()) {
    return (
      <DoctorShell title="Schedule surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          You do not have permission to create surgeries.
        </div>
      </DoctorShell>
    );
  }

  return (
    <DoctorShell
      title="Schedule surgery"
      description="Link the procedure to an existing patient and active IP admission."
    >
      <SurgeryForm />
    </DoctorShell>
  );
}
