import { useMutation, useQueryClient } from "@tanstack/react-query";
import { patientService } from "@/services/patient.service";
import { patientKeys } from "@/services/patient.queries";
import {
  CreatePatientData,
  Patient,
  UpdatePatientData,
} from "@/types/patient.types";
import { toast } from "sonner";
import { invalidateDoctorWorkspaceQueries } from "@/lib/invalidate-doctor-workspace";

export const usePatientMutations = () => {
  const queryClient = useQueryClient();

  const createPatient = useMutation({
    mutationFn: async (
      input: CreatePatientData | { data: CreatePatientData; silent?: boolean },
    ) => {
      const data =
        "data" in input && input.data ? input.data : (input as CreatePatientData);
      const reports = data.previousMedicalReports || [];
      const patient = await patientService.create(data);
      const patientId = String(patient.id || patient._id || "");

      if (patientId && reports.length > 0) {
        for (const report of reports) {
          await patientService.uploadMedicalReport(patientId, report);
        }
      }

      return patient;
    },
    onSuccess: (
      _patient,
      variables:
        | CreatePatientData
        | { data: CreatePatientData; silent?: boolean },
    ) => {
      queryClient.invalidateQueries({ queryKey: patientKeys.lists() });
      invalidateDoctorWorkspaceQueries(queryClient);
      const silent = typeof variables === "object" && "silent" in variables && variables.silent;
      if (!silent) {
        toast.success("Patient created successfully");
      }
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to create patient");
    },
  });

  const updatePatient = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePatientData }) =>
      patientService.update(id, data),
    onSuccess: (_data: Patient, variables) => {
      queryClient.invalidateQueries({ queryKey: patientKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: patientKeys.detail(variables.id),
      });
      invalidateDoctorWorkspaceQueries(queryClient);
      toast.success("Patient updated successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to update patient");
    },
  });

  const activatePatient = useMutation({
    mutationFn: (id: string) => patientService.setActive(id, true),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: patientKeys.lists() });
      queryClient.invalidateQueries({ queryKey: patientKeys.detail(id) });
      invalidateDoctorWorkspaceQueries(queryClient);
      toast.success("Patient activated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || "Failed to activate patient",
      );
    },
  });

  const deactivatePatient = useMutation({
    mutationFn: (id: string) => patientService.setActive(id, false),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: patientKeys.lists() });
      queryClient.invalidateQueries({ queryKey: patientKeys.detail(id) });
      invalidateDoctorWorkspaceQueries(queryClient);
      toast.success("Patient deactivated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || "Failed to deactivate patient",
      );
    },
  });

  return {
    createPatient,
    updatePatient,
    activatePatient,
    deactivatePatient,
  };
};
