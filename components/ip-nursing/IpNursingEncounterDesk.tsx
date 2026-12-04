"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAccessControl } from "@/hooks/useAccessControl";
import { IpMedicineOrdersByRoundPanel } from "@/components/ip-medicine/IpMedicineOrdersByRoundPanel";
import { ipMedicineBillingOrdersQuery } from "@/services/ip-medicine-billing.queries";
import {
  ipNursingService,
  getIpNursingApiErrorMessage,
} from "@/services/ip-nursing.service";
import { generateClientReferenceId } from "@/utils/ip-money.utils";
import { canViewIpNursing, canDocumentIpNursing } from "@/constants/permissions";

interface IpNursingEncounterDeskProps {
  encounterId: string;
}

export function IpNursingEncounterDesk({ encounterId }: IpNursingEncounterDeskProps) {
  const queryClient = useQueryClient();
  const { user, isSuperAdmin } = useAccessControl();
  const permissions = user?.permissions ?? [];
  const canView = canViewIpNursing(permissions, isSuperAdmin);
  const canWrite = canDocumentIpNursing(permissions, isSuperAdmin);
  const canViewMeds =
    isSuperAdmin || permissions.some((p) => p.includes("IP_MEDICINE_VIEW") || p === "ip_medicine:read");

  const timelineQuery = useQuery({
    queryKey: ["ip-nursing", "timeline", encounterId],
    queryFn: () => ipNursingService.getTimeline(encounterId),
    enabled: canView && Boolean(encounterId),
  });

  const ordersQuery = useQuery({
    ...ipMedicineBillingOrdersQuery(encounterId),
    enabled: canViewMeds && Boolean(encounterId),
  });

  const [temperature, setTemperature] = useState("");
  const [pulse, setPulse] = useState("");
  const [spo2, setSpo2] = useState("");
  const [weight, setWeight] = useState("");
  const [systolic, setSystolic] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [assessment, setAssessment] = useState("");
  const [progressNote, setProgressNote] = useState("");

  const vitalsMutation = useMutation({
    mutationFn: () =>
      ipNursingService.createRecord(encounterId, {
        recordType: "vitals",
        clientReferenceId: generateClientReferenceId("vit"),
        vitals: {
          temperature: temperature ? Number(temperature) : undefined,
          heartRate: pulse ? Number(pulse) : undefined,
          spo2: spo2 ? Number(spo2) : undefined,
          weight: weight ? Number(weight) : undefined,
          bloodPressure:
            systolic || diastolic
              ? {
                  systolic: systolic ? Number(systolic) : undefined,
                  diastolic: diastolic ? Number(diastolic) : undefined,
                }
              : undefined,
        },
      }),
    onSuccess: (data) => {
      toast.success(
        data.idempotent ? "Vitals already recorded (idempotent)." : "Vitals recorded.",
      );
      void queryClient.invalidateQueries({
        queryKey: ["ip-nursing", "timeline", encounterId],
      });
      setTemperature("");
      setPulse("");
      setSpo2("");
      setWeight("");
      setSystolic("");
      setDiastolic("");
    },
    onError: (e) =>
      toast.error(getIpNursingApiErrorMessage(e, "Could not record vitals.")),
  });

  const assessmentMutation = useMutation({
    mutationFn: () =>
      ipNursingService.createRecord(encounterId, {
        recordType: "assessment",
        narrative: assessment.trim(),
        clientReferenceId: generateClientReferenceId("nas"),
      }),
    onSuccess: () => {
      toast.success("Nursing assessment saved.");
      setAssessment("");
      void queryClient.invalidateQueries({
        queryKey: ["ip-nursing", "timeline", encounterId],
      });
    },
    onError: (e) =>
      toast.error(getIpNursingApiErrorMessage(e, "Could not save assessment.")),
  });

  const progressMutation = useMutation({
    mutationFn: () =>
      ipNursingService.createRecord(encounterId, {
        recordType: "progress_note",
        narrative: progressNote.trim(),
        clientReferenceId: generateClientReferenceId("npn"),
      }),
    onSuccess: () => {
      toast.success("Progress note saved.");
      setProgressNote("");
      void queryClient.invalidateQueries({
        queryKey: ["ip-nursing", "timeline", encounterId],
      });
    },
    onError: (e) =>
      toast.error(getIpNursingApiErrorMessage(e, "Could not save progress note.")),
  });

  if (!canView) {
    return (
      <p className="text-sm text-muted-foreground">
        You do not have permission to view this inpatient nursing record.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href="/ip-nursing">Back to IP patient list</Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/ip-nursing/encounters/${encounterId}/mar`}>MAR</Link>
        </Button>
      </div>

      {canWrite ? (
        <section className="rounded-xl border p-4 space-y-4">
          <h2 className="text-lg font-semibold">Record vitals</h2>
          <p className="text-xs text-muted-foreground">
            Nurses cannot prescribe or discharge from this screen.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Temperature (°F)">
              <Input value={temperature} onChange={(e) => setTemperature(e.target.value)} />
            </Field>
            <Field label="Pulse">
              <Input value={pulse} onChange={(e) => setPulse(e.target.value)} />
            </Field>
            <Field label="SpO2 (%)">
              <Input value={spo2} onChange={(e) => setSpo2(e.target.value)} />
            </Field>
            <Field label="Weight (kg)">
              <Input value={weight} onChange={(e) => setWeight(e.target.value)} />
            </Field>
            <Field label="BP systolic">
              <Input value={systolic} onChange={(e) => setSystolic(e.target.value)} />
            </Field>
            <Field label="BP diastolic">
              <Input value={diastolic} onChange={(e) => setDiastolic(e.target.value)} />
            </Field>
          </div>
          <Button
            type="button"
            disabled={vitalsMutation.isPending}
            onClick={() => vitalsMutation.mutate()}
          >
            {vitalsMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save vitals
          </Button>
        </section>
      ) : null}

      {canWrite ? (
        <section className="rounded-xl border p-4 space-y-3">
          <h2 className="text-lg font-semibold">Nursing assessment</h2>
          <Textarea
            rows={4}
            value={assessment}
            onChange={(e) => setAssessment(e.target.value)}
            placeholder="Documented nursing assessment…"
          />
          <Button
            type="button"
            disabled={!assessment.trim() || assessmentMutation.isPending}
            onClick={() => assessmentMutation.mutate()}
          >
            Save assessment
          </Button>
        </section>
      ) : null}

      {canWrite ? (
        <section className="rounded-xl border p-4 space-y-3">
          <h2 className="text-lg font-semibold">Nursing progress note</h2>
          <Textarea
            rows={4}
            value={progressNote}
            onChange={(e) => setProgressNote(e.target.value)}
            placeholder="Shift progress note…"
          />
          <Button
            type="button"
            disabled={!progressNote.trim() || progressMutation.isPending}
            onClick={() => progressMutation.mutate()}
          >
            Save progress note
          </Button>
        </section>
      ) : null}

      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="text-lg font-semibold">Clinical timeline</h2>
        {timelineQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {timelineQuery.data?.marNote}
            </p>
            <TimelineTable records={timelineQuery.data?.nursingRecords ?? []} />
          </>
        )}
      </section>

      {canViewMeds ? (
        <section className="rounded-xl border p-4 space-y-3">
          <h2 className="text-lg font-semibold">Medicine orders (read-only)</h2>
          <p className="text-xs text-muted-foreground">
            Dispensing requires IP pharmacy permissions. MAR administration is not enabled.
          </p>
          <IpMedicineOrdersByRoundPanel orders={ordersQuery.data} />
        </section>
      ) : null}
    </div>
  );
}

function TimelineTable({
  records,
}: {
  records: Array<{
    id: string;
    recordType: string;
    narrative: string | null;
    vitals: Record<string, unknown> | null;
    createdAt: string;
  }>;
}) {
  if (!records.length) {
    return <p className="text-sm text-muted-foreground">No nursing documentation yet.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>When</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Details</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="text-xs whitespace-nowrap">
              {new Date(row.createdAt).toLocaleString()}
            </TableCell>
            <TableCell className="capitalize">{row.recordType.replace("_", " ")}</TableCell>
            <TableCell className="text-sm max-w-xl whitespace-pre-wrap">
              {row.narrative ??
                (row.vitals ? JSON.stringify(row.vitals) : "—")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}