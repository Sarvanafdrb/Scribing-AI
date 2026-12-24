"use client";

import { useEffect, useState } from "react";
import { Download, Eye, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useSurgeryAttachments,
  useSurgeryDocumentationMutations,
} from "@/hooks/surgery/useSurgeryDocumentation";
import { surgeryService } from "@/services/surgery.service";
import {
  SURGERY_ATTACHMENT_CATEGORIES,
  type SurgeryAttachment,
  type SurgeryAttachmentCategory,
} from "@/types/surgery.types";
import {
  formatSurgeryDateTime,
  SURGERY_ATTACHMENT_CATEGORY_LABELS,
} from "@/utils/surgery.utils";
import {
  canPreviewPatientReport,
  formatPatientReportFileSize,
  isImagePatientReport,
  isPdfPatientReport,
  readPatientReportErrorMessage,
  validatePatientReportFile,
} from "@/utils/patient-report.utils";
import { healthcareSolid } from "@/lib/healthcare-ui";

export function SurgeryAttachmentsSection({
  surgeryId,
  canEdit,
}: {
  surgeryId: string;
  canEdit: boolean;
}) {
  const { data, isLoading, isError, error, refetch } =
    useSurgeryAttachments(surgeryId);
  const { uploadAttachment, deleteAttachment } =
    useSurgeryDocumentationMutations(surgeryId);
  const [category, setCategory] =
    useState<SurgeryAttachmentCategory>("operative_notes");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SurgeryAttachment | null>(
    null,
  );
  const [preview, setPreview] = useState<{
    attachment: SurgeryAttachment;
    url: string;
  } | null>(null);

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

  const upload = async () => {
    setFormError("");
    if (!file) {
      setFormError("Select a file to upload.");
      return;
    }
    const validationError = validatePatientReportFile(file);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    await uploadAttachment.mutateAsync({
      file,
      category,
      description,
    });
    setFile(null);
    setDescription("");
  };

  const openAttachment = async (
    attachment: SurgeryAttachment,
    download: boolean,
  ) => {
    setOpeningId(`${attachment.id}:${download ? "download" : "view"}`);
    try {
      const blob = await surgeryService.downloadAttachment(
        surgeryId,
        attachment.id,
        { download },
      );
      const typedBlob =
        blob.type && blob.type !== "application/octet-stream"
          ? blob
          : new Blob([blob], {
              type:
                attachment.mimeType || blob.type || "application/octet-stream",
            });
      const url = URL.createObjectURL(typedBlob);

      if (download) {
        const link = document.createElement("a");
        link.href = url;
        link.download = attachment.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        return;
      }

      if (
        canPreviewPatientReport(
          attachment.fileName,
          attachment.mimeType || typedBlob.type,
        )
      ) {
        setPreview((current) => {
          if (current?.url) URL.revokeObjectURL(current.url);
          return { attachment, url };
        });
        return;
      }

      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (openError: unknown) {
      toast.error(await readPatientReportErrorMessage(openError));
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className={healthcareSolid.section}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold">Surgery Attachments</h3>
        <p className="text-sm text-muted-foreground">
          Upload operative notes, consent forms, reports, and images. Files stay
          private to this organization.
        </p>
      </div>

      {canEdit ? (
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(value) =>
                setCategory(value as SurgeryAttachmentCategory)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SURGERY_ATTACHMENT_CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {SURGERY_ATTACHMENT_CATEGORY_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="surgeryAttachmentFile">File</Label>
            <Input
              id="surgeryAttachmentFile"
              type="file"
              accept=".pdf,.doc,.docx,.txt,.rtf,.odt,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tif,.tiff,.dcm,.dicom"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="surgeryAttachmentDescription">Description</Label>
            <Input
              id="surgeryAttachmentDescription"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          {formError ? (
            <p className="text-sm text-destructive md:col-span-2">{formError}</p>
          ) : null}
          <div>
            <Button
              className="rounded-full"
              disabled={uploadAttachment.isPending}
              onClick={() => void upload()}
            >
              {uploadAttachment.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Upload attachment
            </Button>
          </div>
        </div>
      ) : (
        <p className="mb-4 text-sm text-muted-foreground">
          Attachments cannot be changed for this surgery.
        </p>
      )}

      {isLoading ? (
        <div className="flex h-24 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          {(error as Error)?.message || "Unable to load attachments."}
          <Button className="ml-2" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : !data?.length ? (
        <p className="text-sm text-muted-foreground">No attachments uploaded.</p>
      ) : (
        <div className="space-y-3">
          {data.map((attachment) => (
            <div
              key={attachment.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 p-3"
            >
              <div>
                <p className="font-medium">{attachment.fileName}</p>
                <p className="text-sm text-muted-foreground">
                  {SURGERY_ATTACHMENT_CATEGORY_LABELS[attachment.category]} ·{" "}
                  {formatPatientReportFileSize(attachment.fileSize)} ·{" "}
                  {formatSurgeryDateTime(attachment.uploadedAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={openingId === `${attachment.id}:view`}
                  onClick={() => void openAttachment(attachment, false)}
                >
                  <Eye className="mr-1 h-4 w-4" />
                  Preview
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={openingId === `${attachment.id}:download`}
                  onClick={() => void openAttachment(attachment, true)}
                >
                  <Download className="mr-1 h-4 w-4" />
                  Download
                </Button>
                {canEdit ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => setPendingDelete(attachment)}
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Delete
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && closePreview()}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{preview?.attachment.fileName}</DialogTitle>
          </DialogHeader>
          {preview &&
          isImagePatientReport(
            preview.attachment.fileName,
            preview.attachment.mimeType,
          ) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview.url}
              alt={preview.attachment.fileName}
              className="max-h-[70vh] w-full object-contain"
            />
          ) : preview &&
            isPdfPatientReport(
              preview.attachment.fileName,
              preview.attachment.mimeType,
            ) ? (
            <iframe
              title={preview.attachment.fileName}
              src={preview.url}
              className="h-[70vh] w-full rounded-xl border border-border/60"
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Preview is not available for this file type.
            </p>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete attachment</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete {pendingDelete?.fileName}? This cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Keep file
            </Button>
            <Button
              disabled={deleteAttachment.isPending}
              onClick={() => {
                if (!pendingDelete) return;
                void deleteAttachment
                  .mutateAsync(pendingDelete.id)
                  .then(() => setPendingDelete(null));
              }}
            >
              Delete attachment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
