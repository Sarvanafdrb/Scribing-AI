"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PatientCombobox } from "@/app/(admin)/sessions/components/PatientCombobox";
import { useTenantScope } from "@/hooks/useTenantScope";
import {
  useSurgeryIpAdmissions,
  useSurgeryStaff,
} from "@/hooks/surgery/useSurgeries";
import { useSurgeryMutations } from "@/hooks/surgery/useSurgeryMutations";
import {
  ANAESTHESIA_TYPES,
  SURGERY_CATEGORIES,
  SURGERY_TYPE_OPTIONS,
  type AnaesthesiaType,
  type CreateSurgeryData,
  type Surgery,
  type SurgeryCategory,
} from "@/types/surgery.types";
import {
  ANAESTHESIA_TYPE_LABELS,
  isOvernightSurgeryWindow,
  SURGERY_CATEGORY_LABELS,
  SURGERY_TYPE_LABELS,
  toSurgeryDateInput,
  toSurgeryTimeInput,
} from "@/utils/surgery.utils";
import { healthcarePrimaryButton, healthcareSolid } from "@/lib/healthcare-ui";
import { cn } from "@/lib/utils";

type FormState = {
  patientId: string;
  encounterId: string;
  surgeryName: string;
  surgeryType: string;
  category: SurgeryCategory | "";
  surgeryDate: string;
  startTime: string;
  endTime: string;
  operatingRoom: string;
  preOperativeDiagnosis: string;
  plannedProcedure: string;
  primarySurgeonId: string;
  anaesthesiologistId: string;
  anaesthesiaType: AnaesthesiaType | "";
};

const formFromSurgery = (surgery?: Surgery): FormState => {
  if (!surgery) {
    return {
      patientId: "",
      encounterId: "",
      surgeryName: "",
      surgeryType: "",
      category: "",
      surgeryDate: "",
      startTime: "",
      endTime: "",
      operatingRoom: "",
      preOperativeDiagnosis: "",
      plannedProcedure: "",
      primarySurgeonId: "",
      anaesthesiologistId: "",
      anaesthesiaType: "",
    };
  }
  return {
    patientId: surgery.patientId,
    encounterId: surgery.encounterId,
    surgeryName: surgery.surgeryName,
    surgeryType: surgery.surgeryType,
    category: surgery.category,
    surgeryDate: toSurgeryDateInput(surgery.scheduledStartAt),
    startTime: toSurgeryTimeInput(surgery.scheduledStartAt),
    endTime: toSurgeryTimeInput(surgery.scheduledEndAt),
    operatingRoom: surgery.operatingRoom,
    preOperativeDiagnosis: surgery.preOperativeDiagnosis,
    plannedProcedure: surgery.plannedProcedure,
    primarySurgeonId: surgery.primarySurgeonId,
    anaesthesiologistId: surgery.anaesthesiologistId,
    anaesthesiaType: surgery.anaesthesiaType,
  };
};

export function SurgeryForm({
  surgery,
}: {
  surgery?: Surgery;
}) {
  const router = useRouter();
  const { organizationId } = useTenantScope();
  const { data: staff = [], isLoading: staffLoading } = useSurgeryStaff();
  const { createSurgery, updateSurgery } = useSurgeryMutations();
  const [form, setForm] = useState<FormState>(() => formFromSurgery(surgery));
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);

  const { data: admissions = [], isLoading: admissionsLoading } =
    useSurgeryIpAdmissions(surgery ? undefined : form.patientId);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const staffOptions = useMemo(
    () =>
      staff
        .filter((member) => {
          const roleName = member.roleName?.trim() || "";
          return /^doctor$/i.test(roleName) || /anaesth/i.test(roleName);
        })
        .map((member) => ({
          id: member.id,
          label: `${member.fullName}${member.designation ? ` · ${member.designation}` : ""}`,
        })),
    [staff],
  );

  const pending = createSurgery.isPending || updateSurgery.isPending;
  const patientHasNoActiveAdmission =
    !surgery &&
    Boolean(form.patientId) &&
    !admissionsLoading &&
    admissions.length === 0;

  useEffect(() => {
    if (!error) return;
    errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  const showError = (message: string) => {
    setError(message);
    toast.error(message);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const missing: string[] = [];
    if (!surgery && !form.patientId) missing.push("patient");
    if (!surgery && !form.encounterId) {
      missing.push(
        patientHasNoActiveAdmission
          ? "active IP admission (this patient has none)"
          : "active IP admission",
      );
    }
    if (!form.surgeryName.trim()) missing.push("surgery name");
    if (!form.surgeryType) missing.push("surgery type");
    if (!form.category) missing.push("category");
    if (!form.operatingRoom.trim()) missing.push("operating room");
    if (!form.surgeryDate) missing.push("surgery date");
    if (!form.startTime) missing.push("start time");
    if (!form.endTime) missing.push("end time");
    if (!form.primarySurgeonId) missing.push("primary surgeon");
    if (!form.anaesthesiologistId) missing.push("anaesthesiologist");
    if (!form.anaesthesiaType) missing.push("anaesthesia type");
    if (!form.preOperativeDiagnosis.trim()) missing.push("pre-operative diagnosis");
    if (!form.plannedProcedure.trim()) missing.push("planned procedure");
    if (missing.length > 0) {
      showError(`Complete the required fields: ${missing.join(", ")}.`);
      return;
    }
    if (form.primarySurgeonId === form.anaesthesiologistId) {
      showError("Primary surgeon and anaesthesiologist must be different staff members.");
      return;
    }
    if (form.startTime === form.endTime) {
      showError("Surgery end time must be different from the start time.");
      return;
    }
    if (!form.category || !form.anaesthesiaType) {
      showError("Complete the required fields: category, anaesthesia type.");
      return;
    }

    try {
      if (surgery) {
        const updated = await updateSurgery.mutateAsync({
          id: surgery.id,
          data: {
            surgeryName: form.surgeryName.trim(),
            surgeryType: form.surgeryType,
            category: form.category,
            surgeryDate: form.surgeryDate,
            startTime: form.startTime,
            endTime: form.endTime,
            operatingRoom: form.operatingRoom.trim(),
            preOperativeDiagnosis: form.preOperativeDiagnosis.trim(),
            plannedProcedure: form.plannedProcedure.trim(),
            primarySurgeonId: form.primarySurgeonId,
            anaesthesiologistId: form.anaesthesiologistId,
            anaesthesiaType: form.anaesthesiaType,
          },
        });
        router.push(`/doctor/surgery/${updated.id}`);
        return;
      }

      const payload: CreateSurgeryData = {
        organizationId: organizationId || undefined,
        patientId: form.patientId,
        encounterId: form.encounterId,
        surgeryName: form.surgeryName.trim(),
        surgeryType: form.surgeryType,
        category: form.category,
        surgeryDate: form.surgeryDate,
        startTime: form.startTime,
        endTime: form.endTime,
        operatingRoom: form.operatingRoom.trim(),
        preOperativeDiagnosis: form.preOperativeDiagnosis.trim(),
        plannedProcedure: form.plannedProcedure.trim(),
        primarySurgeonId: form.primarySurgeonId,
        anaesthesiologistId: form.anaesthesiologistId,
        anaesthesiaType: form.anaesthesiaType,
      };
      const created = await createSurgery.mutateAsync(payload);
      router.push(`/doctor/surgery/${created.id}`);
    } catch (submitError) {
      const message =
        (submitError as { response?: { data?: { message?: string } } }).response
          ?.data?.message || "Unable to save surgery";
      setError(message);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(healthcareSolid.formCard, "space-y-5 p-6")}
    >
      {!surgery ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Patient</Label>
            <PatientCombobox
              organizationId={organizationId || ""}
              value={form.patientId}
              allowCreate={false}
              onChange={(patientId) => {
                setForm((current) => ({
                  ...current,
                  patientId,
                  encounterId: "",
                }));
              }}
            />
          </div>
          <div className="space-y-2">
            <Label>Active IP admission</Label>
            <Select
              value={form.encounterId || undefined}
              onValueChange={(value) => setField("encounterId", value)}
              disabled={!form.patientId || admissionsLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    form.patientId
                      ? "Select IP admission"
                      : "Select a patient first"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {admissions.map((admission) => (
                  <SelectItem key={admission.id} value={admission.id}>
                    {admission.encounterCode} · {admission.ward} / {admission.bed}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {patientHasNoActiveAdmission ? (
              <p className="text-xs text-destructive">
                This patient has no active IP admission. Admit the patient
                before scheduling a surgery.
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-muted/40 p-4 text-sm">
          <p>
            Patient: {surgery.patientSnapshot.fullName} (
            {surgery.patientSnapshot.patientCode})
          </p>
          <p className="mt-1 text-muted-foreground">
            IP admission {surgery.admissionSnapshot.encounterCode} ·{" "}
            {surgery.admissionSnapshot.ward} / {surgery.admissionSnapshot.bed}
          </p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="surgeryName">Surgery name</Label>
          <Input
            id="surgeryName"
            value={form.surgeryName}
            onChange={(event) => setField("surgeryName", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Surgery type</Label>
          <Select
            value={form.surgeryType || undefined}
            onValueChange={(value) => setField("surgeryType", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {SURGERY_TYPE_OPTIONS.map((type) => (
                <SelectItem key={type} value={type}>
                  {SURGERY_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select
            value={form.category || undefined}
            onValueChange={(value) =>
              setField("category", value as SurgeryCategory)
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {SURGERY_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {SURGERY_CATEGORY_LABELS[category]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="operatingRoom">Operating room</Label>
          <Input
            id="operatingRoom"
            value={form.operatingRoom}
            onChange={(event) => setField("operatingRoom", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="surgeryDate">Surgery date</Label>
          <Input
            id="surgeryDate"
            type="date"
            value={form.surgeryDate}
            onChange={(event) => setField("surgeryDate", event.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="startTime">Start time</Label>
            <Input
              id="startTime"
              type="time"
              value={form.startTime}
              onChange={(event) => setField("startTime", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endTime">End time</Label>
            <Input
              id="endTime"
              type="time"
              value={form.endTime}
              onChange={(event) => setField("endTime", event.target.value)}
            />
          </div>
        </div>
        {isOvernightSurgeryWindow(form.startTime, form.endTime) ? (
          <p className="text-xs text-muted-foreground md:col-span-2">
            End time is earlier than start time, so this surgery is treated as
            ending the next day.
          </p>
        ) : null}
        <div className="space-y-2">
          <Label>Primary surgeon</Label>
          <Select
            value={form.primarySurgeonId || undefined}
            onValueChange={(value) => setField("primarySurgeonId", value)}
            disabled={staffLoading}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select surgeon" />
            </SelectTrigger>
            <SelectContent>
              {staffOptions.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Anaesthesiologist</Label>
          <Select
            value={form.anaesthesiologistId || undefined}
            onValueChange={(value) => setField("anaesthesiologistId", value)}
            disabled={staffLoading}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select anaesthesiologist" />
            </SelectTrigger>
            <SelectContent>
              {staffOptions.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Anaesthesia type</Label>
          <Select
            value={form.anaesthesiaType || undefined}
            onValueChange={(value) =>
              setField("anaesthesiaType", value as AnaesthesiaType)
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select anaesthesia type" />
            </SelectTrigger>
            <SelectContent>
              {ANAESTHESIA_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {ANAESTHESIA_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="preOperativeDiagnosis">Pre-operative diagnosis</Label>
        <Textarea
          id="preOperativeDiagnosis"
          value={form.preOperativeDiagnosis}
          onChange={(event) =>
            setField("preOperativeDiagnosis", event.target.value)
          }
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="plannedProcedure">Planned procedure</Label>
        <Textarea
          id="plannedProcedure"
          value={form.plannedProcedure}
          onChange={(event) => setField("plannedProcedure", event.target.value)}
        />
      </div>

      {error ? (
        <p ref={errorRef} className="text-sm font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          className={healthcarePrimaryButton}
          disabled={pending}
        >
          {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {surgery ? "Save changes" : "Schedule surgery"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
