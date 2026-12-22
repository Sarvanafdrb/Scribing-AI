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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useSurgeryStaff } from "@/hooks/surgery/useSurgeries";
import {
  useSurgeryResourceMutations,
  useSurgeryTeam,
} from "@/hooks/surgery/useSurgeryResources";
import {
  SURGERY_TEAM_ROLES,
  type SurgeryTeamMember,
  type SurgeryTeamRole,
} from "@/types/surgery.types";
import {
  formatSurgeryDateTime,
  fromDateTimeLocalInput,
  SURGERY_TEAM_ROLE_LABELS,
  toDateTimeLocalInput,
} from "@/utils/surgery.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

const emptyDraft = {
  userId: "",
  role: "" as SurgeryTeamRole | "",
  participationStartAt: "",
  participationEndAt: "",
  notes: "",
};

export function SurgeryTeamSection({
  surgeryId,
  canEdit,
}: {
  surgeryId: string;
  canEdit: boolean;
}) {
  const { data: members = [], isLoading, isError, error, refetch } =
    useSurgeryTeam(surgeryId);
  const { data: staff = [] } = useSurgeryStaff({ enabled: canEdit });
  const mutations = useSurgeryResourceMutations(surgeryId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SurgeryTeamMember | null>(null);
  const [removing, setRemoving] = useState<SurgeryTeamMember | null>(null);
  const [draft, setDraft] = useState(emptyDraft);

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setOpen(true);
  };

  const openEdit = (member: SurgeryTeamMember) => {
    setEditing(member);
    setDraft({
      userId: member.userId,
      role: member.role,
      participationStartAt: toDateTimeLocalInput(member.participationStartAt),
      participationEndAt: toDateTimeLocalInput(member.participationEndAt),
      notes: member.notes || "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!draft.role || (!editing && !draft.userId)) return;
    if (editing) {
      await mutations.updateTeamMember.mutateAsync({
        memberId: editing.id,
        data: {
          role: draft.role,
          participationStartAt:
            fromDateTimeLocalInput(draft.participationStartAt) || null,
          participationEndAt:
            fromDateTimeLocalInput(draft.participationEndAt) || null,
          notes: draft.notes,
        },
      });
    } else {
      await mutations.addTeamMember.mutateAsync({
        userId: draft.userId,
        role: draft.role,
        participationStartAt: fromDateTimeLocalInput(draft.participationStartAt),
        participationEndAt: fromDateTimeLocalInput(draft.participationEndAt),
        notes: draft.notes,
      });
    }
    setOpen(false);
  };

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Surgical Team</h3>
          <p className="text-sm text-muted-foreground">
            Assign organization staff and keep historical participation records.
          </p>
        </div>
        {canEdit ? (
          <Button className="rounded-full" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add member
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load surgical team."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : members.length === 0 ? (
        <p className="text-sm text-muted-foreground">No team members recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="rounded-2xl border border-border/60 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {member.staff?.fullName || "Staff member"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {SURGERY_TEAM_ROLE_LABELS[member.role]}
                    {member.staff?.designation
                      ? ` · ${member.staff.designation}`
                      : ""}
                    {member.staff?.department
                      ? ` · ${member.staff.department}`
                      : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatSurgeryDateTime(member.participationStartAt)} –{" "}
                    {formatSurgeryDateTime(member.participationEndAt)}
                  </p>
                  {member.notes ? (
                    <p className="mt-1 text-sm">{member.notes}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={member.isActive ? "default" : "outline"}>
                    {member.isActive ? "Active" : "Historical"}
                  </Badge>
                  {canEdit && member.isActive ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => openEdit(member)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setRemoving(member)}
                      >
                        Remove
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit team member" : "Add team member"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {!editing ? (
              <div className="space-y-2">
                <Label>Staff</Label>
                <Select
                  value={draft.userId || undefined}
                  onValueChange={(value) =>
                    setDraft((current) => ({ ...current, userId: value }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select staff" />
                  </SelectTrigger>
                  <SelectContent>
                    {staff.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.fullName}
                        {person.designation ? ` · ${person.designation}` : ""}
                        {person.department ? ` · ${person.department}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={draft.role || undefined}
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    role: value as SurgeryTeamRole,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {SURGERY_TEAM_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {SURGERY_TEAM_ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Participation start</Label>
                <Input
                  type="datetime-local"
                  value={draft.participationStartAt}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      participationStartAt: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Participation end</Label>
                <Input
                  type="datetime-local"
                  value={draft.participationEndAt}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      participationEndAt: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void save()}
              disabled={
                mutations.addTeamMember.isPending ||
                mutations.updateTeamMember.isPending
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
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>
              The assignment will be marked historical and kept on the surgery
              record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) {
                  void mutations.removeTeamMember.mutateAsync(removing.id);
                }
                setRemoving(null);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
