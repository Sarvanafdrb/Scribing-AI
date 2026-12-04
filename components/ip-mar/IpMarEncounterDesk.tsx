"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAccessControl } from "@/hooks/useAccessControl";
import { canAdministerIpMar, canRecordIpMarException, canViewIpMar } from "@/constants/permissions";
import { getIpMarApiErrorMessage, ipMarService, type IpMarBoardLine } from "@/services/ip-mar.service";
import { generateClientReferenceId } from "@/utils/ip-money.utils";

export function IpMarEncounterDesk({ encounterId }: { encounterId: string }) {
  const qc = useQueryClient();
  const { user, isSuperAdmin } = useAccessControl();
  const perms = user?.permissions ?? [];
  const canView = canViewIpMar(perms, isSuperAdmin);
  const canAdminister = canAdministerIpMar(perms, isSuperAdmin);
  const canException = canRecordIpMarException(perms, isSuperAdmin);
  const [line, setLine] = useState<IpMarBoardLine | null>(null);
  const [mode, setMode] = useState<"administer" | "exception" | null>(null);
  const [qty, setQty] = useState("1");
  const [route, setRoute] = useState("");
  const [notes, setNotes] = useState("");
  const [reason, setReason] = useState("");
  const [exStatus, setExStatus] = useState("refused");
  const submitLockRef = useRef(false);

  const boardQuery = useQuery({
    queryKey: ["ip-mar", "board", encounterId],
    queryFn: () => ipMarService.getBoard(encounterId),
    enabled: canView && Boolean(encounterId),
    refetchOnMount: "always",
  });

  const recordMutation = useMutation({
    mutationFn: (body: Parameters<typeof ipMarService.recordEvent>[1]) =>
      ipMarService.recordEvent(encounterId, body),
    onSuccess: async (data) => {
      toast.success(data.idempotent ? "Already recorded." : "MAR saved.");
      await qc.refetchQueries({ queryKey: ["ip-mar", "board", encounterId] });
      setLine(null);
      setMode(null);
      submitLockRef.current = false;
    },
    onError: (e) => {
      submitLockRef.current = false;
      toast.error(getIpMarApiErrorMessage(e, "Could not save MAR."));
    },
  });

  const allLines = boardQuery.data?.lines ?? [];
  const dueLines = useMemo(
    () => allLines.filter((l) => l.eligibility === "eligible"),
    [allLines],
  );

  if (!canView) {
    return <p className="text-sm text-muted-foreground">No permission to view MAR.</p>;
  }

  const board = boardQuery.data;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/ip-nursing/encounters/${encounterId}`}>Nursing chart</Link>
        </Button>
      </div>
      {boardQuery.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {board ? (
        <section className="rounded-xl border p-4 text-sm space-y-1">
          <div className="font-medium">{board.patient?.name ?? "Patient"}</div>
          <div>Patient ID: {board.patient?.patientCode ?? board.patient?.id ?? "—"}</div>
          <div>Encounter: {board.encounter.code ?? encounterId}</div>
          <div>
            Ward / room / bed:{" "}
            {[
              board.location.catalogWard || board.location.clinicalWard,
              board.location.catalogRoom,
              board.location.catalogBed || board.location.clinicalBed,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
          </div>
          <div>Attending: {board.attendingDoctor ?? "—"}</div>
          <div>
            Admitted:{" "}
            {board.encounter.admittedAt
              ? new Date(board.encounter.admittedAt).toLocaleString()
              : "—"}
          </div>
          <p className="text-xs text-muted-foreground">{board.schedulePolicyNote}</p>
        </section>
      ) : null}
      <section className="rounded-xl border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Medicine</TableHead>
              <TableHead>Prescription</TableHead>
              <TableHead>Prescribed</TableHead>
              <TableHead>Dispensed</TableHead>
              <TableHead>Given</TableHead>
              <TableHead>Remaining</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {dueLines.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-muted-foreground">
                  No medicines currently due for administration.
                </TableCell>
              </TableRow>
            ) : (
              dueLines.map((row) => (
                <TableRow key={`${row.orderId}-${row.prescriptionLineId}`}>
                  <TableCell>
                    {row.medicineName}
                    {row.strength ? ` · ${row.strength}` : ""}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {row.prescriptionId?.slice(-6) ?? "—"}
                  </TableCell>
                  <TableCell>
                    {row.prescribedDoseQuantity} {row.unitOfMeasure}
                  </TableCell>
                  <TableCell>{row.dispensedQuantity}</TableCell>
                  <TableCell>{row.administeredQuantity}</TableCell>
                  <TableCell>{row.remainingToAdminister}</TableCell>
                  <TableCell className="capitalize">{row.status}</TableCell>
                  <TableCell className="text-right space-x-1">
                    {canAdminister ? (
                      <Button
                        size="sm"
                        onClick={() => {
                          setLine(row);
                          setMode("administer");
                          setQty("1");
                          setRoute(row.route || "");
                        }}
                      >
                        Administer
                      </Button>
                    ) : null}
                    {canException ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setLine(row);
                          setMode("exception");
                          setReason("");
                        }}
                      >
                        Exception
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>
      <section className="rounded-xl border overflow-x-auto">
        <h2 className="p-3 text-sm font-semibold border-b">All order lines</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Medicine</TableHead>
              <TableHead>Dispensed</TableHead>
              <TableHead>Given</TableHead>
              <TableHead>Remaining</TableHead>
              <TableHead>Eligibility</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allLines.map((row) => (
              <TableRow key={`all-${row.orderId}-${row.prescriptionLineId}`}>
                <TableCell>{row.medicineName}</TableCell>
                <TableCell>{row.dispensedQuantity}</TableCell>
                <TableCell>{row.administeredQuantity}</TableCell>
                <TableCell>{row.remainingToAdminister}</TableCell>
                <TableCell className="capitalize">{row.eligibility.replace(/_/g, " ")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      <section className="rounded-xl border overflow-x-auto">
        <h2 className="p-3 text-sm font-semibold border-b">Administration history</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Nurse</TableHead>
              <TableHead>Medicine</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(board?.history ?? []).map((h) => (
              <TableRow key={h.id}>
                <TableCell>{new Date(h.administeredAt || h.recordedAt).toLocaleString()}</TableCell>
                <TableCell>{h.administeredByName ?? "—"}</TableCell>
                <TableCell>{h.medicineName}</TableCell>
                <TableCell className="capitalize">{h.status.replace(/_/g, " ")}</TableCell>
                <TableCell>
                  {h.administeredQuantity
                    ? `${h.administeredQuantity} ${h.unitOfMeasure ?? ""}`.trim()
                    : "—"}
                </TableCell>
                <TableCell>{h.route || "—"}</TableCell>
                <TableCell className="max-w-xs truncate">
                  {[h.reason, h.notes].filter(Boolean).join(" — ") || "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      <Dialog open={Boolean(line && mode)} onOpenChange={(o) => !o && (setLine(null), setMode(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{mode === "administer" ? "Confirm administration" : "Record exception"}</DialogTitle>
          </DialogHeader>
          {line ? (
            <div className="space-y-2">
              <p className="font-medium">{line.medicineName}</p>
              {mode === "administer" ? (
                <>
                  <Label className="text-xs">Dose</Label>
                  <Input value={qty} onChange={(e) => setQty(e.target.value)} />
                  <Label className="text-xs">Route</Label>
                  <Input value={route} onChange={(e) => setRoute(e.target.value)} />
                  <Label className="text-xs">Notes</Label>
                  <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </>
              ) : (
                <>
                  <select
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    value={exStatus}
                    onChange={(e) => setExStatus(e.target.value)}
                  >
                    <option value="refused">refused</option>
                    <option value="held">held</option>
                    <option value="missed">missed</option>
                    <option value="not_given">not given</option>
                  </select>
                  <Label className="text-xs">Reason</Label>
                  <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
                </>
              )}
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              disabled={recordMutation.isPending || submitLockRef.current}
              onClick={() => {
                if (!line || submitLockRef.current || recordMutation.isPending) return;
                submitLockRef.current = true;
                if (mode === "administer") {
                  const n = Number(qty);
                  if (!Number.isFinite(n) || n <= 0) {
                    submitLockRef.current = false;
                    return toast.error("Invalid dose");
                  }
                  recordMutation.mutate({
                    orderId: line.orderId,
                    prescriptionLineId: line.prescriptionLineId,
                    status: "administered",
                    administeredQuantity: n,
                    administeredAt: new Date().toISOString(),
                    route: route.trim() || undefined,
                    notes: notes.trim() || undefined,
                    clientReferenceId: generateClientReferenceId("mar"),
                    dispenseId: line.latestDispenseId || undefined,
                  });
                } else {
                  if (!reason.trim()) {
                    submitLockRef.current = false;
                    return toast.error("Reason required");
                  }
                  recordMutation.mutate({
                    orderId: line.orderId,
                    prescriptionLineId: line.prescriptionLineId,
                    status: exStatus,
                    reason: reason.trim(),
                    clientReferenceId: generateClientReferenceId("mar"),
                  });
                }
              }}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}