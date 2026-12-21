"use client";

import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  Scissors,
  Siren,
  XCircle,
} from "lucide-react";
import { healthcareSolid } from "@/lib/healthcare-ui";
import { cn } from "@/lib/utils";
import type { SurgeryDashboardCounts } from "@/types/surgery.types";

const CARDS: {
  key: keyof SurgeryDashboardCounts;
  title: string;
  icon: typeof Scissors;
  iconClass: string;
}[] = [
  {
    key: "total",
    title: "Total Surgeries",
    icon: Scissors,
    iconClass: "bg-slate-800 dark:bg-slate-700",
  },
  {
    key: "scheduled",
    title: "Scheduled Surgeries",
    icon: CalendarCheck,
    iconClass: "bg-sky-600",
  },
  {
    key: "inProgress",
    title: "In Progress",
    icon: Activity,
    iconClass: "bg-amber-500",
  },
  {
    key: "completed",
    title: "Completed Surgeries",
    icon: CheckCircle2,
    iconClass: "bg-emerald-600",
  },
  {
    key: "cancelled",
    title: "Cancelled Surgeries",
    icon: XCircle,
    iconClass: "bg-rose-600",
  },
  {
    key: "emergency",
    title: "Emergency Surgeries",
    icon: Siren,
    iconClass: "bg-orange-600",
  },
];

export function SurgeryStatCards({
  counts,
}: {
  counts?: SurgeryDashboardCounts;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {CARDS.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.key}
            className={cn(healthcareSolid.statCard, "p-5")}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">{card.title}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {counts ? counts[card.key] : "—"}
                </p>
              </div>
              <div
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-2xl text-white",
                  card.iconClass,
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
