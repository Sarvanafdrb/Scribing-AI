import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { surgeryService } from "@/services/surgery.service";
import { surgeryKeys } from "@/services/surgery.queries";
import type {
  SurgeryAttachmentCategory,
  UpdateSurgeryDocumentationData,
} from "@/types/surgery.types";

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosError.response?.data?.message || axiosError.message || fallback;
};

export const useSurgeryDocumentation = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.documentation(surgeryId || ""),
    queryFn: () => surgeryService.getDocumentation(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryAttachments = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.attachments(surgeryId || ""),
    queryFn: () => surgeryService.listAttachments(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryDocumentationMutations = (surgeryId: string) => {
  const queryClient = useQueryClient();

  const invalidateDocumentation = () => {
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.documentation(surgeryId),
    });
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.detail(surgeryId),
    });
  };

  const invalidateAttachments = () => {
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.attachments(surgeryId),
    });
  };

  const saveDraft = useMutation({
    mutationFn: (data: UpdateSurgeryDocumentationData) =>
      surgeryService.updateDocumentation(surgeryId, data),
    onSuccess: () => {
      toast.success("Operative documentation draft saved");
      invalidateDocumentation();
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, "Unable to save operative documentation"),
      );
    },
  });

  const confirmDocumentation = useMutation({
    mutationFn: () => surgeryService.confirmDocumentation(surgeryId),
    onSuccess: () => {
      toast.success("Operative documentation confirmed");
      invalidateDocumentation();
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, "Unable to confirm operative documentation"),
      );
    },
  });

  const uploadAttachment = useMutation({
    mutationFn: (input: {
      file: File;
      category: SurgeryAttachmentCategory;
      description?: string;
    }) => surgeryService.uploadAttachment(surgeryId, input),
    onSuccess: () => {
      toast.success("Attachment uploaded");
      invalidateAttachments();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to upload attachment"));
    },
  });

  const deleteAttachment = useMutation({
    mutationFn: (attachmentId: string) =>
      surgeryService.deleteAttachment(surgeryId, attachmentId),
    onSuccess: () => {
      toast.success("Attachment deleted");
      invalidateAttachments();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to delete attachment"));
    },
  });

  return {
    saveDraft,
    confirmDocumentation,
    uploadAttachment,
    deleteAttachment,
  };
};
