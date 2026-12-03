import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getIpCatalogApiErrorMessage,
  ipCatalogService,
} from "@/services/ip-catalog.service";
import { ipCatalogKeys } from "@/services/ip-catalog.queries";
import { toast } from "sonner";

const invalidateAll = (queryClient: ReturnType<typeof useQueryClient>) =>
  queryClient.invalidateQueries({ queryKey: ipCatalogKeys.all });

export const useIpCatalogMutations = () => {
  const queryClient = useQueryClient();

  const onError = (error: unknown, fallback: string) => {
    toast.error(getIpCatalogApiErrorMessage(error, fallback));
  };

  const createWard = useMutation({
    mutationFn: ipCatalogService.createWard,
    onSuccess: async () => {
      toast.success("Ward created.");
      invalidateAll(queryClient);
      await queryClient.refetchQueries({
        queryKey: ipCatalogKeys.wards(true),
        type: "active",
      });
    },
    onError: (e) => onError(e, "Could not create ward."),
  });

  const updateWard = useMutation({
    mutationFn: (args: {
      wardId: string;
      body: {
        code?: string;
        name?: string;
        wardType?: import("@/types/ip-catalog.types").IpCatalogWardType | null;
      };
    }) => ipCatalogService.updateWard(args.wardId, args.body),
    onSuccess: () => {
      toast.success("Ward updated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update ward."),
  });

  const setWardActive = useMutation({
    mutationFn: (args: { wardId: string; isActive: boolean }) =>
      ipCatalogService.setWardActive(args.wardId, args.isActive),
    onSuccess: (_d, v) => {
      toast.success(v.isActive ? "Ward activated." : "Ward deactivated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update ward status."),
  });

  const createRoom = useMutation({
    mutationFn: ipCatalogService.createRoom,
    onSuccess: () => {
      toast.success("Room created.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not create room."),
  });

  const updateRoom = useMutation({
    mutationFn: (args: {
      roomId: string;
      body: { roomNumber?: string; defaultCategoryId?: string | null };
    }) => ipCatalogService.updateRoom(args.roomId, args.body),
    onSuccess: () => {
      toast.success("Room updated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update room."),
  });

  const setRoomActive = useMutation({
    mutationFn: (args: { roomId: string; isActive: boolean }) =>
      ipCatalogService.setRoomActive(args.roomId, args.isActive),
    onSuccess: (_d, v) => {
      toast.success(v.isActive ? "Room activated." : "Room deactivated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update room status."),
  });

  const createBed = useMutation({
    mutationFn: ipCatalogService.createBed,
    onSuccess: () => {
      toast.success("Bed created.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not create bed."),
  });

  const updateBed = useMutation({
    mutationFn: (args: {
      bedId: string;
      body: {
        bedLabel?: string;
        operationalStatus?: "available" | "reserved" | "maintenance";
      };
    }) => ipCatalogService.updateBed(args.bedId, args.body),
    onSuccess: () => {
      toast.success("Bed updated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update bed."),
  });

  const setBedActive = useMutation({
    mutationFn: (args: { bedId: string; isActive: boolean }) =>
      ipCatalogService.setBedActive(args.bedId, args.isActive),
    onSuccess: (_d, v) => {
      toast.success(v.isActive ? "Bed activated." : "Bed deactivated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update bed status."),
  });

  const createCategory = useMutation({
    mutationFn: ipCatalogService.createCategory,
    onSuccess: () => {
      toast.success("Room category created.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not create category."),
  });

  const updateCategory = useMutation({
    mutationFn: (args: {
      categoryId: string;
      body: {
        code?: string;
        name?: string;
        ratePerDayPaise?: number;
        isActive?: boolean;
      };
    }) => ipCatalogService.updateCategory(args.categoryId, args.body),
    onSuccess: () => {
      toast.success("Category updated.");
      invalidateAll(queryClient);
    },
    onError: (e) => onError(e, "Could not update category."),
  });

  return {
    createWard,
    updateWard,
    setWardActive,
    createRoom,
    updateRoom,
    setRoomActive,
    createBed,
    updateBed,
    setBedActive,
    createCategory,
    updateCategory,
  };
};