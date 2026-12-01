"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Moon, Sun, Sunset } from "lucide-react";
import { toast } from "sonner";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAccessControl } from "@/hooks/useAccessControl";
import { encounterService } from "@/services/encounter.service";
import type { IpRoundListItem, RoundScheduleStatus } from "@/types/encounter.types";
import { userService } from "@/services/user.service";
import type { User } from "@/types/user.types";

const ROUND_GROUP: Record<number, { label: string; icon: typeof Sun }> = {
  1: { label: "Morning", icon: Sun },
  2: { label: "Afternoon", icon: Sunset },
  3: { label: "Night", icon: Moon },
};

const statusVariant = (status: RoundScheduleStatus) => {
  if (status === "completed") return "default";
  if (status === "in_progress") return "secondary";
  if (status === "skipped" || status === "missed") return "destructive";
  return "outline";
};

const apiMessage = (error: unknown): string => {
  const err = error as { response?: { data?: { message?: string } } };
  return err?.response?.data?.message || "Request failed";
};

const toDateTimeLocal = (value?: string | null) => {
  if (!value) return "";
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function DoctorAssignmentPreview({
  roundId,
  doctorId,
}: {
  roundId: string;
  doctorId: string;
}) {
  const preview = useQuery({
    queryKey: ["round-assignment-preview", roundId, doctorId],
    enabled: Boolean(roundId && doctorId),
    queryFn: () => encounterService.previewRoundAssignment(roundId, doctorId),
  });

  if (!doctorId || preview.isLoading) return null;
  if (preview.data?.blockingReason) {
    return (
      <Alert variant="destructive" className="mt-3">
        <AlertDescription>{preview.data.blockingReason}</AlertDescription>
      </Alert>
    );
  }
  if (preview.data?.warnings?.length) {
    return (
      <Alert className="mt-3 border-amber-200 bg-amber-50">
        <AlertDescription>
          {preview.data.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </AlertDescription>
      </Alert>
    );
  }
  if (preview.data?.canAssign) {
    return (
      <p className="mt-2 text-xs text-emerald-700">
        Doctor is available for this round.
      </p>
    );
  }
  return null;
}

export function IpRoundsDesk() {
  const { hasPermission } = useAccessControl();
  const canView = hasPermission("session:read");
  const canManage = hasPermission("session:update");
  const queryClient = useQueryClient();

  const [dateKey, setDateKey] = useState(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [doctorFilter, setDoctorFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [wardFilter, setWardFilter] = useState("");

  const [skipTarget, setSkipTarget] = useState<IpRoundListItem | null>(null);
  const [skipReason, setSkipReason] = useState("");
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false);

  const [assignTarget, setAssignTarget] = useState<IpRoundListItem | null>(null);
  const [assignDoctorId, setAssignDoctorId] = useState("");

  const [reassignTarget, setReassignTarget] = useState<IpRoundListItem | null>(
    null,
  );
  const [reassignDoctorId, setReassignDoctorId] = useState("");
  const [reassignReason, setReassignReason] = useState("");

  const [rescheduleTarget, setRescheduleTarget] =
    useState<IpRoundListItem | null>(null);
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");

  const roundsQuery = useQuery({
    queryKey: ["ip-rounds", dateKey, doctorFilter, statusFilter, wardFilter],
    enabled: canView,
    queryFn: () =>
      encounterService.listIpRounds({
        dateKey,
        doctorId: doctorFilter === "all" ? undefined : doctorFilter,
        status:
          statusFilter === "all"
            ? undefined
            : (statusFilter as RoundScheduleStatus),
        ward: wardFilter.trim() || undefined,
      }),
  });

  const doctorsQuery = useQuery({
    queryKey: ["users", "doctors"],
    enabled: canManage,
    queryFn: () => userService.getAll({ isActive: "true", limit: 200 }),
  });

  const doctorNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of doctorsQuery.data?.users ?? []) {
      const id = String(u._id || u.id);
      map.set(id, `${u.firstName || ""} ${u.lastName || ""}`.trim() || id);
    }
    return map;
  }, [doctorsQuery.data]);

  useEffect(() => {
    if (rescheduleTarget) {
      setRescheduleTime(toDateTimeLocal(rescheduleTarget.scheduledTime));
      setRescheduleReason("");
    }
  }, [rescheduleTarget]);

  const invalidateRounds = async () => {
    await queryClient.invalidateQueries({ queryKey: ["ip-rounds"] });
  };

  const skipMutation = useMutation({
    mutationFn: () => {
      if (!skipTarget) throw new Error("No round selected");
      return encounterService.skipRound(skipTarget.id, skipReason.trim());
    },
    onSuccess: async () => {
      toast.success("Round skipped and documented.");
      setSkipTarget(null);
      setSkipReason("");
      setSkipConfirmOpen(false);
      await invalidateRounds();
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const assignMutation = useMutation({
    mutationFn: () => {
      if (!assignTarget) throw new Error("No round selected");
      return encounterService.assignRoundDoctor(assignTarget.id, assignDoctorId);
    },
    onSuccess: async (data) => {
      if (data.warnings?.length) {
        data.warnings.forEach((w) => toast.message("Assignment notice", { description: w }));
      }
      toast.success("Doctor assigned.");
      setAssignTarget(null);
      setAssignDoctorId("");
      await invalidateRounds();
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const reassignMutation = useMutation({
    mutationFn: () => {
      if (!reassignTarget) throw new Error("No round selected");
      return encounterService.reassignRoundDoctor(reassignTarget.id, {
        newDoctorId: reassignDoctorId,
        reason: reassignReason.trim(),
      });
    },
    onSuccess: async (data) => {
      if (data.warnings?.length) {
        data.warnings.forEach((w) => toast.message("Reassignment notice", { description: w }));
      }
      toast.success("Doctor reassigned.");
      setReassignTarget(null);
      setReassignDoctorId("");
      setReassignReason("");
      await invalidateRounds();
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const rescheduleMutation = useMutation({
    mutationFn: () => {
      if (!rescheduleTarget) throw new Error("No round selected");
      return encounterService.rescheduleRound(rescheduleTarget.id, {
        scheduledTime: new Date(rescheduleTime).toISOString(),
        reason: rescheduleReason.trim(),
      });
    },
    onSuccess: async (data) => {
      if (data.warnings?.length) {
        data.warnings.forEach((w) =>
          toast.message("Reschedule notice", { description: w }),
        );
      }
      toast.success("Round rescheduled.");
      setRescheduleTarget(null);
      setRescheduleTime("");
      setRescheduleReason("");
      await invalidateRounds();
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const grouped = useMemo(() => {
    const rows = roundsQuery.data ?? [];
    const map = new Map<number, IpRoundListItem[]>();
    for (const row of rows) {
      const list = map.get(row.roundNumber) ?? [];
      list.push(row);
      map.set(row.roundNumber, list);
    }
    return [1, 2, 3].map((n) => ({
      roundNumber: n,
      ...ROUND_GROUP[n],
      items: map.get(n) ?? [],
    }));
  }, [roundsQuery.data]);

  const doctorOptions = (doctorsQuery.data?.users ?? []) as User[];

  if (!canView) {
    return <AccessDenied message="You do not have access to IP rounds." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label htmlFor="round-date">Date</Label>
          <Input
            id="round-date"
            type="date"
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
            className="w-[160px]"
          />
        </div>
        <div>
          <Label>Status</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="skipped">Skipped</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Ward contains</Label>
          <Input
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            placeholder="Ward"
            className="w-[140px]"
          />
        </div>
        {canManage && (
          <div>
            <Label>Doctor</Label>
            <Select value={doctorFilter} onValueChange={setDoctorFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All doctors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All doctors</SelectItem>
                {doctorOptions.map((u) => (
                  <SelectItem key={u._id || u.id} value={String(u._id || u.id)}>
                    {u.firstName} {u.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {roundsQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {apiMessage(roundsQuery.error)}
          </AlertDescription>
        </Alert>
      )}

      {roundsQuery.isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading rounds…
        </div>
      )}

      {grouped.map((group) => {
        const Icon = group.icon;
        return (
          <section key={group.roundNumber} className="space-y-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Icon className="h-5 w-5 text-amber-600" />
              {group.label}
            </h2>
            <div className="rounded-xl border bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Ward / Bed</TableHead>
                    <TableHead>Scheduled</TableHead>
                    <TableHead>Assigned doctor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.items.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-sm text-muted-foreground"
                      >
                        No {group.label.toLowerCase()} rounds for this filter.
                      </TableCell>
                    </TableRow>
                  )}
                  {group.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="font-medium">{row.patientName}</div>
                        <div className="text-xs text-muted-foreground">
                          {row.patientCode}
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.ward || "—"} / {row.bed || "—"}
                      </TableCell>
                      <TableCell>
                        {row.scheduledTime
                          ? new Date(row.scheduledTime).toLocaleString()
                          : "—"}
                        {row.skipReason && (
                          <p className="mt-1 text-xs text-red-600">
                            Skipped: {row.skipReason}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {row.assignedDoctorId
                          ? doctorNameById.get(row.assignedDoctorId) ||
                            row.assignedDoctorId
                          : "Unassigned"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(row.status)}>
                          {row.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canManage && row.status === "pending" && (
                          <div className="flex flex-wrap justify-end gap-2">
                            {!row.assignedDoctorId && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setAssignTarget(row);
                                  setAssignDoctorId("");
                                }}
                              >
                                Assign
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRescheduleTarget(row);
                              }}
                            >
                              Reschedule
                            </Button>
                            {row.assignedDoctorId && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setReassignTarget(row);
                                  setReassignDoctorId(
                                    row.assignedDoctorId || "",
                                  );
                                  setReassignReason("");
                                }}
                              >
                                Reassign
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              onClick={() => {
                                setSkipTarget(row);
                                setSkipReason("");
                              }}
                            >
                              Skip
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        );
      })}

      <Dialog open={Boolean(assignTarget)} onOpenChange={() => setAssignTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign doctor</DialogTitle>
          </DialogHeader>
          <Select value={assignDoctorId} onValueChange={setAssignDoctorId}>
            <SelectTrigger>
              <SelectValue placeholder="Select doctor" />
            </SelectTrigger>
            <SelectContent>
              {doctorOptions.map((u) => (
                <SelectItem key={u._id || u.id} value={String(u._id || u.id)}>
                  {u.firstName} {u.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {assignTarget && (
            <DoctorAssignmentPreview
              roundId={assignTarget.id}
              doctorId={assignDoctorId}
            />
          )}
          <DialogFooter>
            <Button
              disabled={!assignDoctorId || assignMutation.isPending}
              onClick={() => assignMutation.mutate()}
            >
              Save assignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(reassignTarget)}
        onOpenChange={() => setReassignTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign doctor</DialogTitle>
          </DialogHeader>
          <Select
            value={reassignDoctorId}
            onValueChange={setReassignDoctorId}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select doctor" />
            </SelectTrigger>
            <SelectContent>
              {doctorOptions.map((u) => (
                <SelectItem key={u._id || u.id} value={String(u._id || u.id)}>
                  {u.firstName} {u.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {reassignTarget && (
            <DoctorAssignmentPreview
              roundId={reassignTarget.id}
              doctorId={reassignDoctorId}
            />
          )}
          <Textarea
            className="mt-3"
            value={reassignReason}
            onChange={(e) => setReassignReason(e.target.value)}
            placeholder="Reason for reassignment (required)"
            rows={3}
          />
          <DialogFooter>
            <Button
              disabled={
                !reassignDoctorId ||
                !reassignReason.trim() ||
                reassignMutation.isPending
              }
              onClick={() => reassignMutation.mutate()}
            >
              Save reassignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(rescheduleTarget)}
        onOpenChange={() => setRescheduleTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule round</DialogTitle>
          </DialogHeader>
          <Label htmlFor="reschedule-time">New time</Label>
          <Input
            id="reschedule-time"
            type="datetime-local"
            value={rescheduleTime}
            onChange={(e) => setRescheduleTime(e.target.value)}
          />
          <Textarea
            className="mt-3"
            value={rescheduleReason}
            onChange={(e) => setRescheduleReason(e.target.value)}
            placeholder="Reason for reschedule (required)"
            rows={3}
          />
          {rescheduleTarget?.assignedDoctorId && (
            <DoctorAssignmentPreview
              roundId={rescheduleTarget.id}
              doctorId={rescheduleTarget.assignedDoctorId}
            />
          )}
          <DialogFooter>
            <Button
              disabled={
                !rescheduleTime ||
                !rescheduleReason.trim() ||
                rescheduleMutation.isPending
              }
              onClick={() => rescheduleMutation.mutate()}
            >
              Save reschedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(skipTarget)}
        onOpenChange={(open) => {
          if (!open) setSkipTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skip round</DialogTitle>
          </DialogHeader>
          <Textarea
            value={skipReason}
            onChange={(e) => setSkipReason(e.target.value)}
            placeholder="Document why this round will not take place"
            rows={4}
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSkipTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!skipReason.trim()}
              onClick={() => setSkipConfirmOpen(true)}
            >
              Review skip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={skipConfirmOpen} onOpenChange={setSkipConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm skip</AlertDialogTitle>
            <AlertDialogDescription>
              This round will be marked skipped and cannot be started without
              creating a new schedule. Reason: {skipReason.trim()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={skipMutation.isPending}
              onClick={() => skipMutation.mutate()}
            >
              Confirm skip
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}