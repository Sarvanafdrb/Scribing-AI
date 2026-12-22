import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { surgeryService } from "@/services/surgery.service";
import { surgeryKeys } from "@/services/surgery.queries";
import { useTenantScope } from "@/hooks/useTenantScope";
import type {
  SurgeryEquipmentCondition,
  SurgeryTeamRole,
} from "@/types/surgery.types";

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosError.response?.data?.message || axiosError.message || fallback;
};

export const useSurgeryTeam = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.team(surgeryId || ""),
    queryFn: () => surgeryService.listTeam(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryConsumables = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.consumables(surgeryId || ""),
    queryFn: () => surgeryService.listConsumables(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryEquipment = (surgeryId?: string) =>
  useQuery({
    queryKey: surgeryKeys.equipment(surgeryId || ""),
    queryFn: () => surgeryService.listEquipment(surgeryId!),
    enabled: Boolean(surgeryId),
  });

export const useSurgeryCatalogMedicines = (search?: string, enabled = true) => {
  const { organizationId } = useTenantScope();
  return useQuery({
    queryKey: surgeryKeys.catalogMedicines({
      organizationId: organizationId || "",
      search: search || "",
    }),
    queryFn: () =>
      surgeryService.listCatalogMedicines({
        organizationId: organizationId || undefined,
        search: search || undefined,
      }),
    enabled: enabled && Boolean(organizationId),
  });
};

export const useSurgeryCatalogBatches = (medicineId?: string) => {
  const { organizationId } = useTenantScope();
  return useQuery({
    queryKey: surgeryKeys.catalogBatches(medicineId || ""),
    queryFn: () =>
      surgeryService.listCatalogBatches(medicineId!, organizationId || undefined),
    enabled: Boolean(medicineId) && Boolean(organizationId),
  });
};

export const useSurgeryResourceMutations = (surgeryId: string) => {
  const queryClient = useQueryClient();

  const invalidateTeam = () => {
    void queryClient.invalidateQueries({ queryKey: surgeryKeys.team(surgeryId) });
  };
  const invalidateConsumables = () => {
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.consumables(surgeryId),
    });
  };
  const invalidateEquipment = () => {
    void queryClient.invalidateQueries({
      queryKey: surgeryKeys.equipment(surgeryId),
    });
  };

  const addTeamMember = useMutation({
    mutationFn: (data: {
      userId: string;
      role: SurgeryTeamRole;
      participationStartAt?: string;
      participationEndAt?: string;
      notes?: string;
    }) => surgeryService.addTeamMember(surgeryId, data),
    onSuccess: () => {
      toast.success("Team member added");
      invalidateTeam();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to add team member"));
    },
  });

  const updateTeamMember = useMutation({
    mutationFn: (input: {
      memberId: string;
      data: {
        role?: SurgeryTeamRole;
        participationStartAt?: string | null;
        participationEndAt?: string | null;
        notes?: string;
      };
    }) => surgeryService.updateTeamMember(surgeryId, input.memberId, input.data),
    onSuccess: () => {
      toast.success("Team member updated");
      invalidateTeam();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to update team member"));
    },
  });

  const removeTeamMember = useMutation({
    mutationFn: (memberId: string) =>
      surgeryService.removeTeamMember(surgeryId, memberId),
    onSuccess: () => {
      toast.success("Team member removed");
      invalidateTeam();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to remove team member"));
    },
  });

  const addConsumable = useMutation({
    mutationFn: (data: {
      itemName: string;
      medicineId?: string | null;
      batchId?: string | null;
      unitOfMeasure: string;
      notes?: string;
      clientReferenceId: string;
    }) => surgeryService.addConsumable(surgeryId, data),
    onSuccess: () => {
      toast.success("Consumable recorded");
      invalidateConsumables();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to add consumable"));
    },
  });

  const updateConsumable = useMutation({
    mutationFn: (input: {
      consumableId: string;
      data: {
        itemName?: string;
        unitOfMeasure?: string;
        notes?: string;
        batchId?: string | null;
      };
    }) =>
      surgeryService.updateConsumable(
        surgeryId,
        input.consumableId,
        input.data,
      ),
    onSuccess: () => {
      toast.success("Consumable updated");
      invalidateConsumables();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to update consumable"));
    },
  });

  const issueConsumable = useMutation({
    mutationFn: (input: {
      consumableId: string;
      quantity: number;
      batchId?: string;
      notes?: string;
      clientReferenceId: string;
    }) =>
      surgeryService.issueConsumable(surgeryId, input.consumableId, {
        quantity: input.quantity,
        batchId: input.batchId,
        notes: input.notes,
        clientReferenceId: input.clientReferenceId,
      }),
    onSuccess: () => {
      toast.success("Consumable issued");
      invalidateConsumables();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to issue consumable"));
    },
  });

  const recordConsumableUsed = useMutation({
    mutationFn: (input: {
      consumableId: string;
      quantity: number;
      notes?: string;
      clientReferenceId: string;
    }) =>
      surgeryService.recordConsumableUsed(surgeryId, input.consumableId, {
        quantity: input.quantity,
        notes: input.notes,
        clientReferenceId: input.clientReferenceId,
      }),
    onSuccess: () => {
      toast.success("Used quantity recorded");
      invalidateConsumables();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to record used quantity"));
    },
  });

  const returnConsumable = useMutation({
    mutationFn: (input: {
      consumableId: string;
      quantity: number;
      notes?: string;
      clientReferenceId: string;
    }) =>
      surgeryService.returnConsumable(surgeryId, input.consumableId, {
        quantity: input.quantity,
        notes: input.notes,
        clientReferenceId: input.clientReferenceId,
      }),
    onSuccess: () => {
      toast.success("Unused quantity returned");
      invalidateConsumables();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to return consumable"));
    },
  });

  const addEquipment = useMutation({
    mutationFn: (data: {
      equipmentName: string;
      identificationNumber?: string;
      usageStartAt?: string;
      usageEndAt?: string;
      condition?: SurgeryEquipmentCondition;
      notes?: string;
    }) => surgeryService.addEquipment(surgeryId, data),
    onSuccess: () => {
      toast.success("Equipment usage recorded");
      invalidateEquipment();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to record equipment"));
    },
  });

  const updateEquipment = useMutation({
    mutationFn: (input: {
      equipmentId: string;
      data: {
        equipmentName?: string;
        identificationNumber?: string;
        usageStartAt?: string | null;
        usageEndAt?: string | null;
        condition?: SurgeryEquipmentCondition;
        notes?: string;
      };
    }) =>
      surgeryService.updateEquipment(surgeryId, input.equipmentId, input.data),
    onSuccess: () => {
      toast.success("Equipment usage updated");
      invalidateEquipment();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to update equipment"));
    },
  });

  const removeEquipment = useMutation({
    mutationFn: (equipmentId: string) =>
      surgeryService.removeEquipment(surgeryId, equipmentId),
    onSuccess: () => {
      toast.success("Equipment record removed");
      invalidateEquipment();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Unable to remove equipment"));
    },
  });

  return {
    addTeamMember,
    updateTeamMember,
    removeTeamMember,
    addConsumable,
    updateConsumable,
    issueConsumable,
    recordConsumableUsed,
    returnConsumable,
    addEquipment,
    updateEquipment,
    removeEquipment,
  };
};
