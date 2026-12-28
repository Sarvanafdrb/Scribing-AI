"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Plus, RefreshCw, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DoctorShell } from "@/components/doctor/DoctorShell";
import { SurgeryStatCards } from "@/components/surgery/SurgeryStatCards";
import { SurgeryTable } from "@/components/surgery/SurgeryTable";
import { useAccessControl } from "@/hooks/useAccessControl";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useSurgeries,
  useSurgeryDashboard,
} from "@/hooks/surgery/useSurgeries";
import {
  SURGERY_CATEGORIES,
  SURGERY_STATUSES,
  SURGERY_TYPE_OPTIONS,
  type SurgeryCategory,
  type SurgeryStatus,
} from "@/types/surgery.types";
import {
  SURGERY_CATEGORY_LABELS,
  SURGERY_STATUS_LABELS,
  SURGERY_TYPE_LABELS,
} from "@/utils/surgery.utils";
import { healthcarePrimaryButton } from "@/lib/healthcare-ui";

const PAGE_SIZE = 10;

export default function DoctorSurgeryPage() {
  const { canViewSurgery, canCreateSurgery, canEditSurgery } = useAccessControl();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [surgeryType, setSurgeryType] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search.trim(), 300);

  const resetPage = () => setPage(1);

  const dashboard = useSurgeryDashboard({
    enabled: canViewSurgery(),
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });
  const list = useSurgeries({
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : (status as SurgeryStatus),
    surgeryType: surgeryType === "all" ? undefined : surgeryType,
    category: category === "all" ? undefined : (category as SurgeryCategory),
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    page,
    limit: PAGE_SIZE,
    enabled: canViewSurgery(),
  });

  if (!canViewSurgery()) {
    return (
      <DoctorShell title="Surgery">
        <div className="glass rounded-3xl p-8 text-center text-muted-foreground">
          You do not have permission to view surgeries.
        </div>
      </DoctorShell>
    );
  }

  const refresh = () => {
    void dashboard.refetch();
    void list.refetch();
  };

  return (
    <DoctorShell
      title="Surgery"
      description="Scheduled procedures linked to active IP admissions."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={refresh}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          {canCreateSurgery() ? (
            <Button asChild className={healthcarePrimaryButton}>
              <Link href="/doctor/surgery/new">
                <Plus className="mr-2 h-4 w-4" />
                Schedule surgery
              </Link>
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-6">
        {dashboard.isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : dashboard.isError ? (
          <div className="glass rounded-3xl p-6 text-center text-sm text-muted-foreground">
            {(dashboard.error as Error)?.message ||
              "Unable to load surgery dashboard."}
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => dashboard.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : (
          <SurgeryStatCards counts={dashboard.data} />
        )}

        <div className="glass grid gap-3 rounded-3xl p-4 md:grid-cols-2 xl:grid-cols-6">
          <Input
            placeholder="Search code, patient, surgery"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              resetPage();
            }}
          />
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              resetPage();
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {SURGERY_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {SURGERY_STATUS_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={surgeryType}
            onValueChange={(value) => {
              setSurgeryType(value);
              resetPage();
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Surgery type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {SURGERY_TYPE_OPTIONS.map((item) => (
                <SelectItem key={item} value={item}>
                  {SURGERY_TYPE_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              resetPage();
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {SURGERY_CATEGORIES.map((item) => (
                <SelectItem key={item} value={item}>
                  {SURGERY_CATEGORY_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              resetPage();
            }}
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              resetPage();
            }}
          />
        </div>

        {list.isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : list.isError ? (
          <div className="glass rounded-3xl p-8 text-center text-sm text-muted-foreground">
            {(list.error as Error)?.message || "Unable to load surgeries."}
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => list.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : list.surgeries.length === 0 ? (
          <div className="glass rounded-3xl border border-dashed border-border/70 p-10 text-center">
            <Scissors className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No surgeries match the current filters.
            </p>
          </div>
        ) : (
          <>
            <SurgeryTable
              surgeries={list.surgeries}
              canEdit={canEditSurgery()}
            />
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Page {list.page} of {list.totalPages} · {list.total} surgeries
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= list.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </DoctorShell>
  );
}
