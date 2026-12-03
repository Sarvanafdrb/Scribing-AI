"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  useIpCatalogBeds,
  useIpCatalogCategories,
  useIpCatalogDashboard,
  useIpCatalogRooms,
  useIpCatalogWards,
} from "@/hooks/ip-catalog/useIpCatalog";
import { useIpCatalogMutations } from "@/hooks/ip-catalog/useIpCatalogMutations";
import { getIpCatalogApiErrorMessage } from "@/services/ip-catalog.service";
import { useAccessControl } from "@/hooks/useAccessControl";
import { useTenantScope } from "@/hooks/useTenantScope";
import { formatPaiseAsInr, rupeesInputToPaise } from "@/utils/ip-money.utils";
import { ROOM_CATEGORY_PRESETS } from "@/utils/ip-room-category-presets";
import {
  IP_WARD_TYPE_OPTIONS,
  ipWardTypeLabel,
} from "@/utils/ip-ward-type-presets";
import type { IpCatalogWardType } from "@/types/ip-catalog.types";
import type { IpCatalogWard } from "@/types/ip-catalog.types";

const CATEGORY_CUSTOM_VALUE = "__custom__";

const paiseToRupeesInput = (paise: number) =>
  Number.isFinite(paise) ? String(paise / 100) : "0";

const statusBadge = (status: string) => {
  const variants: Record<string, string> = {
    occupied: "bg-amber-100 text-amber-900",
    available: "bg-emerald-100 text-emerald-900",
    reserved: "bg-sky-100 text-sky-900",
    maintenance: "bg-slate-200 text-slate-800",
    inactive: "bg-gray-100 text-gray-600",
  };
  return (
    <Badge className={variants[status] ?? ""} variant="secondary">
      {status}
    </Badge>
  );
};

export function IpCatalogAdminPanel() {
  const { organizationName } = useTenantScope();
  const {
    canEditIpAdmissionBilling,
    canViewPatients,
    canViewIpAdmissionBilling,
  } = useAccessControl();
  const canEdit = canEditIpAdmissionBilling();
  const canShowPatient =
    canViewPatients() || canViewIpAdmissionBilling();

  const [wardFilter, setWardFilter] = useState<string>("all");
  const [roomWardFilter, setRoomWardFilter] = useState<string>("all");
  const [bedWardFilter, setBedWardFilter] = useState<string>("all");
  const [bedRoomFilter, setBedRoomFilter] = useState<string>("all");

  const dashboardWardId =
    wardFilter === "all" ? undefined : wardFilter;

  const wardsQuery = useIpCatalogWards(true, true);
  const dashboardQuery = useIpCatalogDashboard(dashboardWardId, true);
  const roomsQuery = useIpCatalogRooms(
    {
      wardId: roomWardFilter === "all" ? undefined : roomWardFilter,
      includeInactive: true,
    },
    true,
  );
  const bedsQuery = useIpCatalogBeds(
    {
      wardId: bedWardFilter === "all" ? undefined : bedWardFilter,
      roomId: bedRoomFilter === "all" ? undefined : bedRoomFilter,
      includeInactive: true,
    },
    true,
  );
  const categoriesQuery = useIpCatalogCategories(true, true);

  const mutations = useIpCatalogMutations();

  const wards = wardsQuery.data ?? [];
  const activeWards = useMemo(
    () => wards.filter((w) => w.isActive),
    [wards],
  );

  const [wardDialog, setWardDialog] = useState<"create" | IpCatalogWard | null>(
    null,
  );
  const [wardForm, setWardForm] = useState<{
    code: string;
    name: string;
    wardType: IpCatalogWardType | "";
  }>({ code: "", name: "", wardType: "general" });

  const [roomDialog, setRoomDialog] = useState<
    "create" | { id: string; roomNumber: string; defaultCategoryId: string | null } | null
  >(null);
  const [roomForm, setRoomForm] = useState({
    wardId: "",
    roomNumber: "",
    defaultCategoryId: "",
  });

  const [bedDialog, setBedDialog] = useState<
    | "create"
    | {
        id: string;
        bedLabel: string;
        operationalStatus: "available" | "reserved" | "maintenance";
      }
    | null
  >(null);
  const [bedForm, setBedForm] = useState({
    roomId: "",
    bedLabel: "",
    operationalStatus: "available" as "available" | "reserved" | "maintenance",
  });

  const [categoryDialog, setCategoryDialog] = useState<
    | "create"
    | { id: string; code: string; name: string; rateRupees: string; isActive: boolean }
    | null
  >(null);
  const [categoryForm, setCategoryForm] = useState({
    code: "",
    name: "",
    rateRupees: "0",
  });
  const [categoryUseCustom, setCategoryUseCustom] = useState(false);

  const categorySelectOptions = useMemo(() => {
    const rows = categoriesQuery.data ?? [];
    const usedCodes = new Set(rows.map((c) => c.code.trim().toUpperCase()));

    const presets = ROOM_CATEGORY_PRESETS.filter(
      (p) => !usedCodes.has(p.code.toUpperCase()),
    ).map((p) => ({
      code: p.code,
      name: p.name,
      ratePerDayPaise: 0,
      existingId: null as string | null,
      label: `${p.code} — ${p.name}`,
    }));

    const existing = rows.map((c) => ({
      code: c.code,
      name: c.name,
      ratePerDayPaise: c.ratePerDayPaise,
      existingId: c.id,
      label: `${c.code} — ${c.name} (saved · ${formatPaiseAsInr(c.ratePerDayPaise)}/day)`,
    }));

    return [...presets, ...existing];
  }, [categoriesQuery.data]);

  const [confirmDeactivate, setConfirmDeactivate] = useState<{
    type: "ward" | "room" | "bed" | "category";
    id: string;
    label: string;
  } | null>(null);

  const openCreateWard = () => {
    setWardForm({ code: "", name: "", wardType: "general" });
    setWardDialog("create");
  };

  const submitWard = async () => {
    if (!wardForm.code.trim() || !wardForm.name.trim()) {
      toast.error("Code and name are required.");
      return;
    }
    const wardType = wardForm.wardType || undefined;
    if (wardDialog === "create") {
      await mutations.createWard.mutateAsync({
        code: wardForm.code.trim(),
        name: wardForm.name.trim(),
        wardType,
      });
    } else if (wardDialog && typeof wardDialog === "object") {
      await mutations.updateWard.mutateAsync({
        wardId: wardDialog.id,
        body: {
          code: wardForm.code.trim(),
          name: wardForm.name.trim(),
          wardType: wardType ?? null,
        },
      });
    }
    setWardDialog(null);
  };

  const activeCategories = useMemo(
    () => (categoriesQuery.data ?? []).filter((c) => c.isActive),
    [categoriesQuery.data],
  );

  const openCreateRoom = () => {
    setRoomForm({
      wardId: activeWards[0]?.id ?? "",
      roomNumber: "",
      defaultCategoryId: activeCategories[0]?.id ?? "",
    });
    setRoomDialog("create");
  };

  const submitRoom = async () => {
    if (!roomForm.wardId || !roomForm.roomNumber.trim()) {
      toast.error("Ward and room number are required.");
      return;
    }
    if (!roomForm.defaultCategoryId) {
      toast.error(
        "Select a tariff category. Create one under the Tariffs tab first.",
      );
      return;
    }
  if (roomDialog === "create") {
      await mutations.createRoom.mutateAsync({
        wardId: roomForm.wardId,
        roomNumber: roomForm.roomNumber.trim(),
        defaultCategoryId: roomForm.defaultCategoryId || undefined,
      });
    } else if (roomDialog && typeof roomDialog === "object") {
      await mutations.updateRoom.mutateAsync({
        roomId: roomDialog.id,
        body: {
          roomNumber: roomForm.roomNumber.trim(),
          defaultCategoryId: roomForm.defaultCategoryId || null,
        },
      });
    }
    setRoomDialog(null);
  };

  const submitBed = async () => {
    if (bedDialog === "create") {
      if (!bedForm.roomId || !bedForm.bedLabel.trim()) {
        toast.error("Room and bed label are required.");
        return;
      }
      await mutations.createBed.mutateAsync({
        roomId: bedForm.roomId,
        bedLabel: bedForm.bedLabel.trim(),
      });
    } else if (bedDialog && typeof bedDialog === "object") {
      await mutations.updateBed.mutateAsync({
        bedId: bedDialog.id,
        body: {
          bedLabel: bedForm.bedLabel.trim(),
          operationalStatus: bedForm.operationalStatus,
        },
      });
    }
    setBedDialog(null);
  };

  const submitCategory = async () => {
    const paise = rupeesInputToPaise(categoryForm.rateRupees);
    if (paise === null) {
      toast.error("Enter a valid daily rent in INR (0 allowed for free rooms).");
      return;
    }
    if (!categoryForm.code.trim() || !categoryForm.name.trim()) {
      toast.error("Code and name are required.");
      return;
    }
    if (categoryDialog === "create") {
      await mutations.createCategory.mutateAsync({
        code: categoryForm.code.trim(),
        name: categoryForm.name.trim(),
        ratePerDayPaise: paise,
      });
    } else if (categoryDialog && typeof categoryDialog === "object") {
      await mutations.updateCategory.mutateAsync({
        categoryId: categoryDialog.id,
        body: {
          code: categoryForm.code.trim(),
          name: categoryForm.name.trim(),
          ratePerDayPaise: paise,
        },
      });
    }
    setCategoryDialog(null);
  };

  const runDeactivate = async () => {
    if (!confirmDeactivate) return;
    const { type, id } = confirmDeactivate;
    if (type === "ward") await mutations.setWardActive.mutateAsync({ wardId: id, isActive: false });
    if (type === "room") await mutations.setRoomActive.mutateAsync({ roomId: id, isActive: false });
    if (type === "bed") await mutations.setBedActive.mutateAsync({ bedId: id, isActive: false });
    if (type === "category")
      await mutations.updateCategory.mutateAsync({
        categoryId: id,
        body: { isActive: false },
      });
    setConfirmDeactivate(null);
  };

  const dashboard = dashboardQuery.data;
  const isBusy =
    mutations.createWard.isPending ||
    mutations.updateWard.isPending ||
    mutations.createRoom.isPending;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">IP Bed Catalog</h1>
        <p className="text-muted-foreground">
          Wards, rooms, beds, and room tariffs for inpatient admissions
        </p>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="dashboard">Availability</TabsTrigger>
          <TabsTrigger value="wards">Wards</TabsTrigger>
          <TabsTrigger value="rooms">Rooms</TabsTrigger>
          <TabsTrigger value="beds">Beds</TabsTrigger>
          <TabsTrigger value="categories">Tariffs</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="w-full sm:w-64">
              <Label>Ward filter</Label>
              <Select value={wardFilter} onValueChange={setWardFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All wards" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All active wards</SelectItem>
                  {activeWards.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {dashboardQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : dashboard ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                ["Wards", dashboard.wardCount],
                ["Rooms", dashboard.roomCount],
                ["Total beds", dashboard.bedCount],
                ["Available", dashboard.availableBedCount],
                ["Occupied", dashboard.occupiedBedCount],
                ["Reserved", dashboard.reservedBedCount],
                ["Maintenance", dashboard.maintenanceBedCount],
                ["Inactive", dashboard.inactiveBedCount],
              ].map(([label, value]) => (
                <Card key={label}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">{value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="wards">
          {canEdit && (
            <div className="mb-4 flex justify-end">
              <Button onClick={openCreateWard}>
                <Plus className="mr-2 h-4 w-4" />
                Add ward
              </Button>
            </div>
          )}
          <div className="rounded-md border bg-white overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Rooms</TableHead>
                  <TableHead>Beds</TableHead>
                  <TableHead>Occupied</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Status</TableHead>
                  {canEdit && <TableHead className="w-[120px]" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {wardsQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : wardsQuery.isError ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="text-center py-8 text-destructive text-sm"
                    >
                      {getIpCatalogApiErrorMessage(
                        wardsQuery.error,
                        "Could not load wards.",
                      )}
                    </TableCell>
                  </TableRow>
                ) : wards.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="text-center py-8 text-muted-foreground text-sm"
                    >
                      No wards for{" "}
                      {organizationName?.trim() || "this organization"}.
                      {canEdit
                        ? " Add a ward, or ask your admin to fix ward organizationId in the database if rows were created before the catalog scope fix."
                        : null}
                    </TableCell>
                  </TableRow>
                ) : (
                  wards.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell>{w.code}</TableCell>
                      <TableCell>{w.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {ipWardTypeLabel(w.wardType)}
                      </TableCell>
                      <TableCell>{w.roomCount}</TableCell>
                      <TableCell>{w.bedCount}</TableCell>
                      <TableCell>{w.occupiedBedCount}</TableCell>
                      <TableCell>{w.availableBedCount}</TableCell>
                      <TableCell>
                        {w.isActive ? (
                          <Badge variant="outline">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      {canEdit && (
                        <TableCell className="space-x-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setWardForm({
                                code: w.code,
                                name: w.name,
                                wardType: w.wardType ?? "general",
                              });
                              setWardDialog(w);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {w.isActive ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setConfirmDeactivate({
                                  type: "ward",
                                  id: w.id,
                                  label: w.name,
                                })
                              }
                            >
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                mutations.setWardActive.mutate({
                                  wardId: w.id,
                                  isActive: true,
                                })
                              }
                            >
                              Activate
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="rooms">
          <div className="mb-4 flex flex-col sm:flex-row gap-3 sm:items-end sm:justify-between">
            <div className="w-full sm:w-56">
              <Label>Filter by ward</Label>
              <Select value={roomWardFilter} onValueChange={setRoomWardFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All wards</SelectItem>
                  {wards.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {canEdit && (
              <Button onClick={openCreateRoom}>
                <Plus className="mr-2 h-4 w-4" />
                Add room
              </Button>
            )}
          </div>
          <div className="rounded-md border bg-white overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ward</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Daily rent</TableHead>
                  <TableHead>Beds</TableHead>
                  <TableHead>Status</TableHead>
                  {canEdit && <TableHead />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(roomsQuery.data ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canEdit ? 7 : 6}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No rooms yet. Add a ward, create a tariff under Tariffs,
                      then add a room with a category assigned.
                    </TableCell>
                  </TableRow>
                ) : null}
                {(roomsQuery.data ?? []).map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.wardName}</TableCell>
                    <TableCell>{r.roomNumber}</TableCell>
                    <TableCell>{r.categoryName ?? "—"}</TableCell>
                    <TableCell>{formatPaiseAsInr(r.ratePerDayPaise)}</TableCell>
                    <TableCell>{r.bedCount}</TableCell>
                    <TableCell>
                      {r.isActive ? "Active" : "Inactive"}
                    </TableCell>
                    {canEdit && (
                      <TableCell className="space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setRoomForm({
                              wardId: r.wardId,
                              roomNumber: r.roomNumber,
                              defaultCategoryId: r.defaultCategoryId ?? "",
                            });
                            setRoomDialog({
                              id: r.id,
                              roomNumber: r.roomNumber,
                              defaultCategoryId: r.defaultCategoryId,
                            });
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {r.isActive ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setConfirmDeactivate({
                                type: "room",
                                id: r.id,
                                label: `Room ${r.roomNumber}`,
                              })
                            }
                          >
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              mutations.setRoomActive.mutate({
                                roomId: r.id,
                                isActive: true,
                              })
                            }
                          >
                            Activate
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {(roomsQuery.data ?? []).some(
              (r) => !r.defaultCategoryId || r.ratePerDayPaise == null,
            ) ? (
              <p className="mt-2 text-xs text-amber-800">
                Some rooms have no tariff category — edit the room and pick a
                category under Tariffs to show daily rent.
              </p>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="beds">
          <div className="mb-4 flex flex-col lg:flex-row gap-3 lg:items-end lg:justify-between">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="w-full sm:w-48">
                <Label>Ward</Label>
                <Select value={bedWardFilter} onValueChange={(v) => {
                  setBedWardFilter(v);
                  setBedRoomFilter("all");
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {wards.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full sm:w-48">
                <Label>Room</Label>
                <Select
                  value={bedRoomFilter}
                  onValueChange={setBedRoomFilter}
                  disabled={bedWardFilter === "all"}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All in ward</SelectItem>
                    {(roomsQuery.data ?? [])
                      .filter(
                        (r) =>
                          bedWardFilter === "all" || r.wardId === bedWardFilter,
                      )
                      .map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.roomNumber}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {canEdit && (
              <Button
                onClick={() => {
                  const roomList = (roomsQuery.data ?? []).filter((r) => r.isActive);
                  setBedForm({
                    roomId: roomList[0]?.id ?? "",
                    bedLabel: "",
                    operationalStatus: "available",
                  });
                  setBedDialog("create");
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add bed
              </Button>
            )}
          </div>
          <div className="rounded-md border bg-white overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bed</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Ward</TableHead>
                  <TableHead>Status</TableHead>
                  {canShowPatient && <TableHead>Patient</TableHead>}
                  <TableHead>Active</TableHead>
                  {canEdit && <TableHead />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(bedsQuery.data ?? []).map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>{b.bedLabel}</TableCell>
                    <TableCell>{b.roomNumber}</TableCell>
                    <TableCell>{b.wardName}</TableCell>
                    <TableCell>{statusBadge(b.occupancyStatus)}</TableCell>
                    {canShowPatient && (
                      <TableCell>{b.currentPatient?.name ?? "—"}</TableCell>
                    )}
                    <TableCell>{b.isActive ? "Yes" : "No"}</TableCell>
                    {canEdit && (
                      <TableCell className="space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setBedForm({
                              roomId: b.roomId,
                              bedLabel: b.bedLabel,
                              operationalStatus: b.operationalStatus,
                            });
                            setBedDialog({
                              id: b.id,
                              bedLabel: b.bedLabel,
                              operationalStatus: b.operationalStatus,
                            });
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {b.isActive ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={b.occupancyStatus === "occupied"}
                            onClick={() =>
                              setConfirmDeactivate({
                                type: "bed",
                                id: b.id,
                                label: `Bed ${b.bedLabel}`,
                              })
                            }
                          >
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              mutations.setBedActive.mutate({
                                bedId: b.id,
                                isActive: true,
                              })
                            }
                          >
                            Activate
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="categories">
          {canEdit && (
            <div className="mb-4 flex justify-end">
              <Button
                onClick={() => {
                  setCategoryForm({ code: "", name: "", rateRupees: "0" });
                  setCategoryUseCustom(false);
                  setCategoryDialog("create");
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add category
              </Button>
            </div>
          )}
          <div className="rounded-md border bg-white overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Daily rent (INR)</TableHead>
                  <TableHead>Status</TableHead>
                  {canEdit && <TableHead />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(categoriesQuery.data ?? []).map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.code}</TableCell>
                    <TableCell>{c.name}</TableCell>
                    <TableCell>{formatPaiseAsInr(c.ratePerDayPaise)}</TableCell>
                    <TableCell>{c.isActive ? "Active" : "Inactive"}</TableCell>
                    {canEdit && (
                      <TableCell className="space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setCategoryForm({
                              code: c.code,
                              name: c.name,
                              rateRupees: (c.ratePerDayPaise / 100).toFixed(2),
                            });
                            setCategoryDialog({
                              id: c.id,
                              code: c.code,
                              name: c.name,
                              rateRupees: (c.ratePerDayPaise / 100).toFixed(2),
                              isActive: c.isActive,
                            });
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {c.isActive ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setConfirmDeactivate({
                                type: "category",
                                id: c.id,
                                label: c.name,
                              })
                            }
                          >
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              mutations.updateCategory.mutate({
                                categoryId: c.id,
                                body: { isActive: true },
                              })
                            }
                          >
                            Activate
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            New room rent charges use the current category rate; posted charges
            keep the rate captured at billing time.
          </p>
        </TabsContent>
      </Tabs>

      <Dialog
        open={wardDialog !== null}
        onOpenChange={(o) => !o && setWardDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {wardDialog === "create" ? "Create ward" : "Edit ward"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Code</Label>
              <Input
                value={wardForm.code}
                onChange={(e) =>
                  setWardForm((s) => ({ ...s, code: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Name</Label>
              <Input
                value={wardForm.name}
                onChange={(e) =>
                  setWardForm((s) => ({ ...s, name: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Ward type</Label>
              <Select
                value={wardForm.wardType || "general"}
                onValueChange={(v) =>
                  setWardForm((s) => ({
                    ...s,
                    wardType: v as IpCatalogWardType,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {IP_WARD_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWardDialog(null)}>
              Cancel
            </Button>
            <Button onClick={submitWard} disabled={isBusy}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={roomDialog !== null}
        onOpenChange={(o) => !o && setRoomDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {roomDialog === "create" ? "Create room" : "Edit room"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {roomDialog === "create" && (
              <div>
                <Label>Ward</Label>
                <Select
                  value={roomForm.wardId}
                  onValueChange={(v) =>
                    setRoomForm((s) => ({ ...s, wardId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select ward" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeWards.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Room number</Label>
              <Input
                value={roomForm.roomNumber}
                onChange={(e) =>
                  setRoomForm((s) => ({ ...s, roomNumber: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Category (tariff) *</Label>
              <Select
                value={roomForm.defaultCategoryId || undefined}
                onValueChange={(v) =>
                  setRoomForm((s) => ({
                    ...s,
                    defaultCategoryId: v,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select tariff category" />
                </SelectTrigger>
                <SelectContent>
                  {activeCategories.length === 0 ? (
                    <SelectItem value="__missing" disabled>
                      No tariffs — add under Tariffs tab first
                    </SelectItem>
                  ) : (
                    activeCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({formatPaiseAsInr(c.ratePerDayPaise)}/day)
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                Daily rent on the Rooms list comes from this category.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoomDialog(null)}>
              Cancel
            </Button>
            <Button onClick={submitRoom}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={bedDialog !== null} onOpenChange={(o) => !o && setBedDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {bedDialog === "create" ? "Create bed" : "Edit bed"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {bedDialog === "create" && (
              <div>
                <Label>Room</Label>
                <Select
                  value={bedForm.roomId}
                  onValueChange={(v) =>
                    setBedForm((s) => ({ ...s, roomId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(roomsQuery.data ?? [])
                      .filter((r) => r.isActive)
                      .map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.wardName} / {r.roomNumber}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Bed label / number</Label>
              <Input
                value={bedForm.bedLabel}
                onChange={(e) =>
                  setBedForm((s) => ({ ...s, bedLabel: e.target.value }))
                }
              />
            </div>
            {bedDialog !== "create" && (
              <div>
                <Label>Operational status</Label>
                <Select
                  value={bedForm.operationalStatus}
                  onValueChange={(v) =>
                    setBedForm((s) => ({
                      ...s,
                      operationalStatus: v as typeof s.operationalStatus,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="reserved">Reserved</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBedDialog(null)}>
              Cancel
            </Button>
            <Button onClick={submitBed}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={categoryDialog !== null}
        onOpenChange={(o) => !o && setCategoryDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {categoryDialog === "create" ? "Create category" : "Edit tariff"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {categoryDialog === "create" ? (
              <>
                <div>
                  <Label>Code</Label>
                  <Select
                    value={
                      categoryUseCustom
                        ? CATEGORY_CUSTOM_VALUE
                        : categoryForm.code || undefined
                    }
                    onValueChange={(code) => {
                      if (code === CATEGORY_CUSTOM_VALUE) {
                        setCategoryUseCustom(true);
                        setCategoryForm((s) => ({ ...s, code: "", name: "" }));
                        return;
                      }
                      setCategoryUseCustom(false);
                      const option = categorySelectOptions.find(
                        (row) => row.code === code,
                      );
                      if (!option) return;
                      if (option.existingId) {
                        setCategoryDialog({
                          id: option.existingId,
                          code: option.code,
                          name: option.name,
                          rateRupees: paiseToRupeesInput(option.ratePerDayPaise),
                          isActive: true,
                        });
                        setCategoryForm({
                          code: option.code,
                          name: option.name,
                          rateRupees: paiseToRupeesInput(option.ratePerDayPaise),
                        });
                        toast.message(
                          "This category already exists — update the daily rent below.",
                        );
                        return;
                      }
                      setCategoryForm((s) => ({
                        ...s,
                        code: option.code,
                        name: option.name,
                      }));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select or type custom code" />
                    </SelectTrigger>
                    <SelectContent>
                      {categorySelectOptions.map((row) => (
                        <SelectItem key={`code-${row.code}`} value={row.code}>
                          {row.label}
                        </SelectItem>
                      ))}
                      <SelectItem value={CATEGORY_CUSTOM_VALUE}>
                        Custom code…
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Name</Label>
                  {categoryUseCustom ? (
                    <Input
                      value={categoryForm.name}
                      onChange={(e) =>
                        setCategoryForm((s) => ({ ...s, name: e.target.value }))
                      }
                      placeholder="Category name"
                    />
                  ) : (
                    <Select
                      value={categoryForm.name || undefined}
                      onValueChange={(name) => {
                        const option = categorySelectOptions.find(
                          (row) => row.name === name,
                        );
                        if (!option) return;
                        if (option.existingId) {
                          setCategoryDialog({
                            id: option.existingId,
                            code: option.code,
                            name: option.name,
                            rateRupees: paiseToRupeesInput(
                              option.ratePerDayPaise,
                            ),
                            isActive: true,
                          });
                          setCategoryForm({
                            code: option.code,
                            name: option.name,
                            rateRupees: paiseToRupeesInput(
                              option.ratePerDayPaise,
                            ),
                          });
                          toast.message(
                            "This category already exists — update the daily rent below.",
                          );
                          return;
                        }
                        setCategoryForm((s) => ({
                          ...s,
                          code: option.code,
                          name: option.name,
                        }));
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category name" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorySelectOptions.map((row) => (
                          <SelectItem key={`name-${row.code}`} value={row.name}>
                            {row.name}
                            {row.existingId
                              ? ` (${row.code} · saved)`
                              : ` (${row.code})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                {categoryUseCustom ? (
                  <div>
                    <Label>Code (custom)</Label>
                    <Input
                      value={categoryForm.code}
                      onChange={(e) =>
                        setCategoryForm((s) => ({ ...s, code: e.target.value }))
                      }
                      placeholder="e.g. VIP"
                    />
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <div>
                  <Label>Code</Label>
                  <Input
                    value={categoryForm.code}
                    onChange={(e) =>
                      setCategoryForm((s) => ({ ...s, code: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label>Name</Label>
                  <Input
                    value={categoryForm.name}
                    onChange={(e) =>
                      setCategoryForm((s) => ({ ...s, name: e.target.value }))
                    }
                  />
                </div>
              </>
            )}
            <div>
              <Label>Daily rent (INR)</Label>
              <Input
                inputMode="decimal"
                placeholder="0 for free rooms"
                value={categoryForm.rateRupees}
                onChange={(e) =>
                  setCategoryForm((s) => ({ ...s, rateRupees: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryDialog(null)}>
              Cancel
            </Button>
            <Button onClick={submitCategory}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmDeactivate !== null}
        onOpenChange={(o) => !o && setConfirmDeactivate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {confirmDeactivate?.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              This uses soft deactivation. Historical admissions and charges are
              preserved. Deactivation may fail if beds are still occupied or
              wards have active allocations.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={runDeactivate}>
              Deactivate
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}