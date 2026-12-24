import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { surgeryService } from "@/services/surgery.service";
import { surgeryKeys } from "@/services/surgery.queries";
import type {
  SaveSurgeryVitalReadingData,
  UpdateSurgeryExecutionData,
} from "@/types/surgery.types";

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosError.response?.data?.message || axiosError.message || fallback;
};

export const useSurgeryExecution = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.execution(surgeryId || ""),
    queryFn: () => surgeryService.getExecution(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryVitals = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.vitals(surgeryId || ""),
    queryFn: () => surgeryService.listVitals(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryExecutionMutations = (surgeryId: string) => {
  const queryClient = useQueryClient();

  const invalidateExecution = () => {
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.execution(surgeryId),
    });
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.detail(surgeryId),
    });
  };

  const invalidateVitals = () => {
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.vitals(surgeryId),
    });
  };

  const updateExecution = useMutation({
    mutationFn: (data: UpdateSurgeryExecutionData) =>
      surgeryService.updateExecution(surgeryId, data),
    onSuccess: () => {
      toast.success("Surgery execution updated");
      invalidateExecution();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to update surgery execution"));
    },
  });

  const addVital = useMutation({
    mutationFn: (data: SaveSurgeryVitalReadingData) =>
      surgeryService.addVital(surgeryId, data),
    onSuccess: () => {
      toast.success("Vital reading recorded");
      invalidateVitals();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to record vital reading"));
    },
  });

  const updateVital = useMutation({
    mutationFn: (input: { vitalId: string; data: SaveSurgeryVitalReadingData }) =>
      surgeryService.updateVital(surgeryId, input.vitalId, input.data),
    onSuccess: () => {
      toast.success("Vital reading updated");
      invalidateVitals();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to update vital reading"));
    },
  });

  const deleteVital = useMutation({
    mutationFn: (vitalId: string) =>
      surgeryService.deleteVital(surgeryId, vitalId),
    onSuccess: () => {
      toast.success("Vital reading deleted");
      invalidateVitals();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to delete vital reading"));
    },
  });

  return { updateExecution, addVital, updateVital, deleteVital };
};
