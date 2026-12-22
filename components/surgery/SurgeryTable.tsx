"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SurgeryStatusBadge } from "@/components/surgery/SurgeryStatusBadge";
import type { Surgery } from "@/types/surgery.types";
import { getSurgeryId } from "@/types/surgery.types";
import {
  formatSurgeryDateTime,
  SURGERY_TYPE_LABELS,
} from "@/utils/surgery.utils";

export function SurgeryTable({
  surgeries,
  canEdit,
}: {
  surgeries: Surgery[];
  canEdit: boolean;
}) {
  return (
    <div className="glass overflow-x-auto rounded-3xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Surgery Code</TableHead>
            <TableHead>Patient Name</TableHead>
            <TableHead>Patient ID</TableHead>
            <TableHead>Surgery Name</TableHead>
            <TableHead>Surgery Type</TableHead>
            <TableHead>Operating Room</TableHead>
            <TableHead>Primary Surgeon</TableHead>
            <TableHead>Scheduled Date & Time</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {surgeries.map((surgery) => {
            const id = getSurgeryId(surgery);
            const typeLabel =
              SURGERY_TYPE_LABELS[
                surgery.surgeryType as keyof typeof SURGERY_TYPE_LABELS
              ] || surgery.surgeryType;
            const canEditRow =
              canEdit &&
              (surgery.status === "draft" || surgery.status === "scheduled");
            return (
              <TableRow key={id}>
                <TableCell className="font-medium">
                  {surgery.surgeryCode}
                </TableCell>
                <TableCell>{surgery.patientSnapshot?.fullName || "—"}</TableCell>
                <TableCell>
                  {surgery.patientSnapshot?.patientCode || "—"}
                </TableCell>
                <TableCell>{surgery.surgeryName}</TableCell>
                <TableCell className="capitalize">{typeLabel}</TableCell>
                <TableCell>{surgery.operatingRoom}</TableCell>
                <TableCell>
                  {surgery.primarySurgeon?.fullName || "—"}
                </TableCell>
                <TableCell>
                  {formatSurgeryDateTime(surgery.scheduledStartAt)}
                </TableCell>
                <TableCell>
                  <SurgeryStatusBadge status={surgery.status} />
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm" className="rounded-full">
                      <Link href={`/doctor/surgery/${id}`}>View</Link>
                    </Button>
                    {canEditRow ? (
                      <Button asChild variant="outline" size="sm" className="rounded-full">
                        <Link href={`/doctor/surgery/${id}/edit`}>Edit</Link>
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
