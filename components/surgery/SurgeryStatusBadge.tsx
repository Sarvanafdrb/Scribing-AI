"use client";

import { Badge } from "@/components/ui/badge";
import type { SurgeryStatus } from "@/types/surgery.types";
import { SURGERY_STATUS_LABELS } from "@/utils/surgery.utils";
import { cn } from "@/lib/utils";

const STATUS_CLASS: Record<SurgeryStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
  ready_for_surgery:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200",
  in_progress:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  completed_pending_documentation:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  pending_doctor_approval:
    "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200",
  finalized:
    "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
  cancelled: "bg-destructive/10 text-destructive",
};

export function SurgeryStatusBadge({ status }: { status: SurgeryStatus }) {
  return (
    <Badge variant="outline" className={cn("border-0", STATUS_CLASS[status])}>
      {SURGERY_STATUS_LABELS[status]}
    </Badge>
  );
}
