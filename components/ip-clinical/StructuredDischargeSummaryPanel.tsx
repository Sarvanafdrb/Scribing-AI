"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { encounterService } from "@/services/encounter.service";

type StructuredDischargeSummaryPanelProps = {
  encounterId: string;
  enabled?: boolean;
};

export function StructuredDischargeSummaryPanel({
  encounterId,
  enabled = true,
}: StructuredDischargeSummaryPanelProps) {
  const query = useQuery({
    queryKey: ["structured-discharge-summary", encounterId],
    queryFn: () => encounterService.getStructuredDischargeSummary(encounterId),
    enabled: enabled && Boolean(encounterId),
  });

  if (query.isLoading) {
    return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
  }

  if (query.isError) {
    return (
      <p className="text-sm text-destructive">
        Could not load structured discharge summary.
      </p>
    );
  }

  const data = query.data;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Review required — not auto-signed</AlertTitle>
        <AlertDescription>{data.disclaimer}</AlertDescription>
      </Alert>
      {data.missingSectionCount > 0 ? (
        <p className="text-sm text-amber-800">
          {data.missingSectionCount} section(s) have no documented data yet:{" "}
          {data.missingSections.join(", ")}.
        </p>
      ) : null}
      <dl className="grid gap-3 sm:grid-cols-2">
        {data.sections.map((section) => (
          <div
            key={section.key}
            className="rounded-lg border p-3 bg-card text-sm"
          >
            <dt className="flex items-center gap-2 font-medium text-foreground">
              {section.label}
              <Badge
                variant={section.status === "present" ? "secondary" : "outline"}
              >
                {section.status === "present" ? "Documented" : "Missing"}
              </Badge>
            </dt>
            <dd className="mt-2 whitespace-pre-wrap text-muted-foreground">
              {section.value ?? "—"}
            </dd>
            {section.source ? (
              <p className="mt-1 text-xs text-muted-foreground/80">
                Source: {section.source}
              </p>
            ) : null}
          </div>
        ))}
      </dl>
    </div>
  );
}