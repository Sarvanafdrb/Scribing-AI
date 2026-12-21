import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { surgeryService } from "@/services/surgery.service";
import { surgeryKeys } from "@/services/surgery.queries";
import type { CreateSurgeryData, SurgeryStatus } from "@/types/surgery.types";

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosError.response?.data?.message || axiosError.message || fallback;
};

export const useSurgeryMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: surgeryKeys.all });
  };

  const createSurgery = useMutation({
    mutationFn: (data: CreateSurgeryData) => surgeryService.create(data),
    onSuccess: () => {
      toast.success("Surgery scheduled");
      invalidate();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to create surgery"));
    },
  });

  const changeStatus = useMutation({
    mutationFn: (input: {
      id: string;
      status: SurgeryStatus;
      cancellationReason?: string;
    }) =>
      surgeryService.changeStatus(input.id, {
        status: input.status,
        cancellationReason: input.cancellationReason,
      }),
    onSuccess: () => {
      toast.success("Surgery status updated");
      invalidate();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to update surgery status"));
    },
  });

  return { createSurgery, changeStatus };
};
