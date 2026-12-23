"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, Eye, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePatient } from "@/hooks/patients/usePatients";
import { useAccessControl } from "@/hooks/useAccessControl";
import { patientService } from "@/services/patient.service";
import {
  PATIENT_MEDICAL_REPORT_CATEGORIES,
  type PatientMedicalReport,
} from "@/types/patient.types";
import {
  canPreviewPatientReport,
  filterPatientReportsByCategory,
  formatPatientReportFileSize,
  formatPatientReportFileType,
  getPatientReportCategoryLabel,
  isImagePatientReport,
  isPdfPatientReport,
  readPatientReportErrorMessage,
} from "@/utils/patient-report.utils";
import { cn } from "@/lib/utils";

interface PreviousMedicalReportsSectionProps {
  patientId: string;
  variant?: "full" | "compact";
  className?: string;
}

const formatUploadDate = (value?: string) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

export function PreviousMedicalReportsSection({
  patientId,
  variant = "full",
  className,
}: PreviousMedicalReportsSectionProps) {
  const { canViewPatients } = useAccessControl();
  const compact = variant === "compact";
  const [expanded, setExpanded] = useState(!compact);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    report: PatientMedicalReport;
    url: string;
  } | null>(null);

  const { data: patient, isLoading, isError } = usePatient(patientId);

  const reports = useMemo(
    () => patient?.previousMedicalReports || [],
    [patient?.previousMedicalReports],
  );
  const visibleReports = useMemo(
    () => filterPatientReportsByCategory(reports, categoryFilter),
    [categoryFilter, reports],
  );

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview?.url]);

  const closePreview = () => {
    setPreview((current) => {
      if (current?.url) URL.revokeObjectURL(current.url);
      return null;
    });
  };

  const openReport = async (
    report: PatientMedicalReport,
    download: boolean,
  ) => {
    const reportId = String(report.id || "");
    if (!patientId || !reportId) {
      toast.error("This historical document is missing a file reference.");
      return;
    }

    setOpeningId(`${reportId}:${download ? "download" : "view"}`);
    try {
      const blob = await patientService.downloadMedicalReport(
        patientId,
        reportId,
        { download },
      );
      const typedBlob =
        blob.type && blob.type !== "application/octet-stream"
          ? blob
          : new Blob([blob], {
              type: report.mimeType || blob.type || "application/octet-stream",
            });
      const url = URL.createObjectURL(typedBlob);

      if (download) {
        const link = document.createElement("a");
        link.href = url;
        link.download = report.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        return;
      }

      if (
        canPreviewPatientReport(
          report.fileName,
          report.mimeType || typedBlob.type,
        )
      ) {
        setPreview((current) => {
          if (current?.url) URL.revokeObjectURL(current.url);
          return { report, url };
        });
        return;
      }

      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error: unknown) {
      toast.error(await readPatientReportErrorMessage(error));
    } finally {
      setOpeningId(null);
    }
  };

  if (!patientId) return null;

  if (!canViewPatients()) {
    return (
      <section
        className={cn(
          "glass rounded-3xl border border-border/60 p-4 sm:p-5",
          className,
        )}
      >
        <h2 className="text-sm font-semibold text-foreground">
          Previous Medical Reports / Documents
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You do not have permission to view this patient&apos;s historical
          medical documents.
        </p>
      </section>
    );
  }

  const reportCountLabel = `${reports.length} historical document${
    reports.length === 1 ? "" : "s"
  }`;

  return (
    <>
      <section
        className={cn(
          "glass rounded-3xl border border-border/60",
          compact ? "p-4" : "p-4 sm:p-5",
          className,
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground sm:text-base">
                Previous Medical Reports / Documents
              </h2>
              <Badge variant="secondary" className="rounded-full">
                Historical
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Uploaded historical medical documents for this patient. Review the
              original file before using it in clinical decisions. These
              documents do not change the current consultation, diagnosis,
              medications, prescriptions, admissions, or lab orders.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="rounded-full">
              {isLoading ? "Loading…" : reportCountLabel}
            </Badge>
            {compact ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
              >
                {expanded ? "Hide" : "Review"}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    expanded && "rotate-180",
                  )}
                />
              </Button>
            ) : null}
          </div>
        </div>

        {expanded ? (
          <div className="mt-4 space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Report categories
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={categoryFilter === "all" ? "default" : "outline"}
                  className="rounded-full"
                  onClick={() => setCategoryFilter("all")}
                >
                  All
                </Button>
                {PATIENT_MEDICAL_REPORT_CATEGORIES.map((category) => {
                  const count = reports.filter(
                    (report) => report.category === category.value,
                  ).length;
                  return (
                    <Button
                      key={category.value}
                      type="button"
                      size="sm"
                      variant={
                        categoryFilter === category.value
                          ? "default"
                          : "outline"
                      }
                      className="rounded-full"
                      onClick={() => setCategoryFilter(category.value)}
                    >
                      {category.label}
                      {count ? ` · ${count}` : ""}
                    </Button>
                  );
                })}
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading historical medical documents…
              </div>
            ) : isError ? (
              <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center text-sm text-destructive">
                Failed to load previous medical reports. Please try again.
              </div>
            ) : reports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/70 px-4 py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  No previous medical reports / documents
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  This patient has no uploaded historical medical documents on
                  file.
                </p>
              </div>
            ) : visibleReports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
                No historical documents in the{" "}
                {getPatientReportCategoryLabel(categoryFilter)} category.
              </div>
            ) : (
              <ul
                className={cn(
                  "space-y-3",
                  compact && "max-h-80 overflow-y-auto pr-1",
                )}
              >
                {visibleReports.map((report) => {
                  const reportId = String(report.id || "");
                  const viewing = openingId === `${reportId}:view`;
                  const downloading = openingId === `${reportId}:download`;
                  return (
                    <li
                      key={
                        reportId || `${report.fileName}-${report.uploadedAt}`
                      }
                      className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-background/50 p-3 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary" className="rounded-full">
                            {getPatientReportCategoryLabel(report.category)}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Historical document
                          </span>
                        </div>
                        <p className="truncate text-sm font-medium text-foreground">
                          {report.fileName}
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            {formatPatientReportFileType(
                              report.fileName,
                              report.mimeType,
                            )}
                            {report.fileSize
                              ? ` · ${formatPatientReportFileSize(report.fileSize)}`
                              : ""}
                          </span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {report.description?.trim() || "No description"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Uploaded {formatUploadDate(report.uploadedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          disabled={!reportId || Boolean(openingId)}
                          onClick={() => void openReport(report, false)}
                        >
                          {viewing ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          View Report
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          disabled={!reportId || Boolean(openingId)}
                          onClick={() => void openReport(report, true)}
                        >
                          {downloading ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Download Report
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null}
      </section>

      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) closePreview();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {preview
                ? getPatientReportCategoryLabel(preview.report.category)
                : "Historical medical document"}
            </DialogTitle>
            <DialogDescription>
              {preview?.report.fileName || "Preview"}
              {preview?.report.description?.trim()
                ? ` · ${preview.report.description.trim()}`
                : ""}
              {" · Historical document for clinician review only."}
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="max-h-[70vh] overflow-auto rounded-2xl border border-border/60 bg-muted/20">
              {isImagePatientReport(
                preview.report.fileName,
                preview.report.mimeType,
              ) ? (
                <img
                  src={preview.url}
                  alt={preview.report.fileName}
                  className="mx-auto max-h-[70vh] w-auto max-w-full object-contain"
                />
              ) : isPdfPatientReport(
                  preview.report.fileName,
                  preview.report.mimeType,
                ) ? (
                <iframe
                  title={preview.report.fileName}
                  src={preview.url}
                  className="h-[70vh] w-full bg-white"
                />
              ) : (
                <p className="p-6 text-sm text-muted-foreground">
                  Preview is not available for this file type. Download the
                  document to review it.
                </p>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
