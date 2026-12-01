"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSession } from "@/hooks/sessions/useSession";
import { useAuthStore } from "@/store/auth.store";
import { encounterService } from "@/services/encounter.service";
import { sessionKeys } from "@/services/session.queries";
import { userService } from "@/services/user.service";
import { roleService } from "@/services/role.service";
import type { Session, SessionUser } from "@/types/session.types";
import type { AuthUser } from "@/types/auth.types";
import { formatDateTimeLocalInput } from "@/utils/datetime.utils";
import { useAccessControl } from "@/hooks/useAccessControl";
import { IpCatalogBedPicker } from "@/components/ip-admission/IpCatalogBedPicker";

const resolveEntityId = (value: unknown): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const obj = value as { id?: string; _id?: string };
    return String(obj.id || obj._id || "");
  }
  return String(value);
};

/** Doctor who owns / conducted this consultation (session.userId). */
const getSessionAttendingDoctorId = (
  session?: Session | null,
  authUser?: AuthUser | null,
): string => {
  const fromSession = resolveEntityId(session?.userId);
  if (fromSession) return fromSession;
  return resolveEntityId(authUser);
};

interface AdmitPatientModalProps {
  sessionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdmitPatientModal({
  sessionId,
  open,
  onOpenChange,
}: AdmitPatientModalProps) {
  const queryClient = useQueryClient();
  const { data: session } = useSession(sessionId);
  const { user } = useAuthStore();
  const organizationId =
    typeof session?.organizationId === "object"
      ? session?.organizationId?._id || session?.organizationId?.id
      : session?.organizationId;

  const [ward, setWard] = useState("");
  const [bed, setBed] = useState("");
  const [reason, setReason] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);
  const [attendingDoctorId, setAttendingDoctorId] = useState("");
  const [admittedAt, setAdmittedAt] = useState(() =>
    formatDateTimeLocalInput(),
  );
  const [catalogBedId, setCatalogBedId] = useState("");
  const { canEditIpAdmissionBilling } = useAccessControl();

  const preferredDoctorId = useMemo(
    () => getSessionAttendingDoctorId(session, user),
    [session, user],
  );

  const { data: rolesData } = useQuery({
    queryKey: ["roles", "admit-modal", organizationId],
    queryFn: () => roleService.getAll(String(organizationId)),
    enabled: open && Boolean(organizationId),
  });

  const doctorRoleId = useMemo(() => {
    const doctorRole = (rolesData || []).find(
      (role) => role.name?.toLowerCase() === "doctor",
    );
    return doctorRole?.id || doctorRole?._id || "";
  }, [rolesData]);

  const doctorsQuery = useQuery({
    queryKey: ["doctors-for-admit", organizationId, doctorRoleId],
    enabled: open && Boolean(organizationId) && Boolean(doctorRoleId),
    queryFn: () =>
      userService.getAll({
        organizationId: String(organizationId),
        roleId: doctorRoleId,
        isActive: "true",
        limit: 100,
        page: 1,
      }),
  });

  const doctorOptions = useMemo(() => {
    const fromApi = doctorsQuery.data?.users || [];
    if (!preferredDoctorId) return fromApi;

    const alreadyListed = fromApi.some(
      (doctor) => resolveEntityId(doctor) === preferredDoctorId,
    );
    if (alreadyListed) return fromApi;

    const sessionDoctor =
      typeof session?.userId === "object" ? session.userId : null;
    if (sessionDoctor?.firstName || sessionDoctor?.lastName) {
      return [sessionDoctor as SessionUser & { _id?: string; id?: string }, ...fromApi];
    }

    if (user && resolveEntityId(user) === preferredDoctorId) {
      return [
        {
          id: user.id,
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
        },
        ...fromApi,
      ];
    }

    return fromApi;
  }, [doctorsQuery.data?.users, preferredDoctorId, session?.userId, user]);

  useEffect(() => {
    if (!open) {
      // Safety: never leave the page click-blocked after admit/cancel.
      document.body.style.removeProperty("pointer-events");
      document.body.style.removeProperty("overflow");
      return;
    }

    setAdmittedAt(formatDateTimeLocalInput());
  }, [open]);

  useEffect(() => {
    if (!open) return;

    if (!preferredDoctorId) return;

    const matched = doctorOptions.find(
      (doctor) => resolveEntityId(doctor) === preferredDoctorId,
    );
    setAttendingDoctorId(
      matched ? resolveEntityId(matched) : preferredDoctorId,
    );
  }, [open, preferredDoctorId, doctorOptions]);

  const admitMutation = useMutation({
    mutationFn: () =>
      encounterService.admitPatient(sessionId, {
        ward: ward.trim() || undefined,
        bed: bed.trim() || undefined,
        catalogBedId: catalogBedId || undefined,
        reason: reason.trim() || undefined,
        attendingDoctorId,
        admittedAt: admittedAt
          ? new Date(admittedAt).toISOString()
          : undefined,
        isEmergency,
      }),
    onSuccess: async () => {
      // Close dialog BEFORE refetch flips encounter to IP. Otherwise the parent
      // can unmount this modal while open and leave a stuck overlay that blocks
      // Save / Preview / Voice Edit clicks.
      onOpenChange(false);
      setWard("");
      setBed("");
      setReason("");
      setIsEmergency(false);

      // Let Radix finish unmounting the portal, then refresh session data.
      await new Promise((resolve) => window.setTimeout(resolve, 50));

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: sessionKeys.detail(sessionId),
        }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.lists() }),
      ]);
      toast.success("Patient admitted — encounter is now IP");
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || "Failed to admit patient");
    },
  });

  const canSubmit =
    attendingDoctorId &&
    !admitMutation.isPending &&
    (Boolean(catalogBedId) || (ward.trim() && bed.trim()));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Admit Patient</DialogTitle>
          <DialogDescription>
            Convert this encounter from OP to IP and capture admission details.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {canEditIpAdmissionBilling() ? (
            <Field label="Catalog bed (admission staff)">
              <IpCatalogBedPicker
                value={catalogBedId}
                onChange={setCatalogBedId}
                enabled={open}
                onBedSelected={(bed) => {
                  if (bed) {
                    setWard(bed.wardName);
                    setBed(`${bed.roomNumber}/${bed.bedLabel}`);
                  }
                }}
              />
              <p className="mt-1 text-xs text-gray-500">
                Requires IP admission edit permission. Doctors without this
                permission can admit with clinical ward/bed only; staff assign
                catalog beds from IP billing.
              </p>
            </Field>
          ) : null}
          <Field label="Clinical ward (display)">
            <input
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              placeholder={catalogBedId ? "Optional if catalog bed selected" : "e.g. A12"}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
            />
          </Field>
          <Field label="Clinical bed (display)">
            <input
              value={bed}
              onChange={(e) => setBed(e.target.value)}
              placeholder={catalogBedId ? "Optional if catalog bed selected" : "e.g. 08"}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
            />
          </Field>
          <Field label="Admission Reason">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="Optional"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
            />
          </Field>
          <Field label="Attending Doctor">
            <select
              value={attendingDoctorId}
              onChange={(e) => setAttendingDoctorId(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
            >
              <option value="">Select doctor</option>
              {doctorOptions.map((doctor) => {
                const id = resolveEntityId(doctor);
                return (
                  <option key={id} value={id}>
                    Dr. {doctor.firstName} {doctor.lastName}
                  </option>
                );
              })}
            </select>
          </Field>
          <Field label="Admission date & time">
            <input
              type="datetime-local"
              value={admittedAt}
              onChange={(e) => setAdmittedAt(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
            />
          </Field>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-200 px-3 py-2.5 text-sm hover:bg-gray-50">
            <input
              type="checkbox"
              checked={isEmergency}
              onChange={(e) => setIsEmergency(e.target.checked)}
              className="accent-teal-600"
            />
            Emergency IP (priority in doctor queue)
          </label>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => admitMutation.mutate()}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {admitMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Admit
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
    <label className="block space-y-1">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      {children}
    </label>
  );
}
