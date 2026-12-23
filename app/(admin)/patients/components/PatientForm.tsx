"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FixedFormActions } from "@/components/ui/fixed-form-actions";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  CreatePatientData,
  Patient,
  PatientGender,
  UpdatePatientData,
  BLOOD_GROUPS,
  BloodGroup,
  PATIENT_MEDICAL_REPORT_CATEGORIES,
  PatientMedicalReportCategory,
  PatientMedicalReportUpload,
} from "@/types/patient.types";
import {
  PATIENT_REPORT_ACCEPT,
  PATIENT_REPORT_ALLOWED_TYPES_HINT,
  PATIENT_REPORT_MAX_FILES,
  formatPatientReportFileSize,
  formatPatientReportFileType,
  validatePatientReportFile,
} from "@/utils/patient-report.utils";
import { organizationService } from "@/services/organization.service";
import { useTenantScope } from "@/hooks/useTenantScope";
import {
  calculateAgeFromDateOfBirth,
  INDIAN_MOBILE_LENGTH,
  INDIAN_PHONE_ERROR,
  PATIENT_DOB_INPUT_PLACEHOLDER,
  PATIENT_DOB_INVALID_MESSAGE,
  parsePatientDateOfBirthInput,
  patientDateOfBirthToInputValue,
  patientDateOfBirthToIso,
  sanitizeAgeInput,
  sanitizeIndianPhoneInput,
} from "@/utils/patient.utils";
import { Organization } from "@/types/organization.types";

const genderOptions: { value: PatientGender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "unknown", label: "Unknown" },
];

const bloodGroupOptions: { value: BloodGroup; label: string }[] =
  BLOOD_GROUPS.map((group) => ({ value: group, label: group }));

const DOB_OR_AGE_MESSAGE = "Please provide either Date of Birth or Age.";

const getOrganizationOptionId = (org: Organization): string => {
  const rawId = org.id || org._id;
  if (!rawId) return "";
  return typeof rawId === "string" ? rawId : String(rawId);
};

const getInitialAge = (patient?: Patient) => {
  if (!patient) return undefined;
  if (patient.dateOfBirth) {
    return calculateAgeFromDateOfBirth(patient.dateOfBirth) ?? patient.age;
  }
  return patient.age;
};

const patientSchema = z
  .object({
    firstName: z.string().trim().min(2, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    gender: z.enum(["male", "female", "other", "unknown"]),
    dateOfBirth: z.string().optional().or(z.literal("")),
    age: z
      .number()
      .int()
      .min(0, "Age must be 0 or greater")
      .max(150, "Age must be 150 or less")
      .optional(),
    phoneNumber: z
      .string()
      .min(1, "Phone number is required")
      .transform(sanitizeIndianPhoneInput)
      .refine((digits) => /^[6-9]\d{9}$/.test(digits), {
        message: INDIAN_PHONE_ERROR,
      }),
    email: z.string().email("Invalid email").optional().or(z.literal("")),
    address: z.string().trim().optional(),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""])
      .optional(),
    organizationId: z.string().min(1, "Organization is required"),
  })
  .superRefine((data, ctx) => {
    const hasDob = Boolean(data.dateOfBirth?.trim());
    const hasAge = data.age !== undefined;

    if (hasDob && !parsePatientDateOfBirthInput(data.dateOfBirth!)) {
      ctx.addIssue({
        code: "custom",
        message: PATIENT_DOB_INVALID_MESSAGE,
        path: ["dateOfBirth"],
      });
    }

    if (!hasDob && !hasAge) {
      ctx.addIssue({
        code: "custom",
        message: DOB_OR_AGE_MESSAGE,
        path: ["dateOfBirth"],
      });
      ctx.addIssue({
        code: "custom",
        message: DOB_OR_AGE_MESSAGE,
        path: ["age"],
      });
    }
  });

type PatientFormData = z.infer<typeof patientSchema>;

interface PatientFormProps {
  initialData?: Patient;
  onSubmit: (data: CreatePatientData | UpdatePatientData) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
  cancelLabel?: string;
  /** Use sticky footer inside dialogs instead of page-fixed bar. */
  actionsVariant?: "page" | "dialog";
}

type ReportDraft = {
  id: string;
  category: PatientMedicalReportCategory | "";
  files: File[];
  description: string;
};

const createEmptyReportDraft = (): ReportDraft => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  category: "",
  files: [],
  description: "",
});

const isReportDraftEmpty = (draft: ReportDraft) =>
  !draft.category && draft.files.length === 0 && !draft.description.trim();

const getReportFileKey = (file: File) =>
  `${file.name}:${file.size}:${file.lastModified}`;

const countSelectedReportFiles = (drafts: ReportDraft[]) =>
  drafts.reduce((total, draft) => total + draft.files.length, 0);

const getOrgId = (patient?: Patient) => {
  if (!patient?.organizationId) return "";
  if (typeof patient.organizationId === "object") {
    return patient.organizationId._id || patient.organizationId.id || "";
  }
  return patient.organizationId;
};

const SectionHeading = ({
  title,
  description,
}: {
  title: string;
  description?: string;
}) => (
  <div className="space-y-1">
    <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    {description ? (
      <p className="text-xs text-muted-foreground">{description}</p>
    ) : null}
  </div>
);

export function PatientForm({
  initialData,
  onSubmit,
  isLoading = false,
  submitLabel = "Create Patient",
  onCancel,
  cancelLabel = "Cancel",
  actionsVariant = "page",
}: PatientFormProps) {
  const isEditing = Boolean(initialData?.id || initialData?._id);
  const hasFixedActions = Boolean(onCancel);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const {
    organizationId: scopedOrgId,
    organizationName: scopedOrgName,
    canManageAllOrganizations,
  } = useTenantScope();

  const form = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      firstName: initialData?.firstName || "",
      lastName: initialData?.lastName || "",
      gender: initialData?.gender || "unknown",
      dateOfBirth: patientDateOfBirthToInputValue(initialData?.dateOfBirth),
      age: getInitialAge(initialData),
      phoneNumber: sanitizeIndianPhoneInput(initialData?.phoneNumber || ""),
      email: initialData?.email || "",
      address: initialData?.address || "",
      bloodGroup: initialData?.bloodGroup || "",
      organizationId: getOrgId(initialData) || scopedOrgId || "",
    },
  });

  const dateOfBirth = form.watch("dateOfBirth");
  const hasDateOfBirth = Boolean(dateOfBirth?.trim());

  useEffect(() => {
    if (!hasDateOfBirth) return;

    const calculatedAge = calculateAgeFromDateOfBirth(dateOfBirth);
    if (calculatedAge !== null) {
      form.setValue("age", calculatedAge, { shouldValidate: true });
    }
  }, [dateOfBirth, form, hasDateOfBirth]);

  const { data: orgData } = useQuery({
    queryKey: ["organizations", "patient-form"],
    queryFn: () => organizationService.getAll({ limit: 100, page: 1 }),
    enabled: canManageAllOrganizations && !isEditing,
  });

  useEffect(() => {
    if (!isEditing && scopedOrgId && !canManageAllOrganizations) {
      form.setValue("organizationId", scopedOrgId);
    }
  }, [form, isEditing, scopedOrgId, canManageAllOrganizations]);

  const organizations = orgData?.organizations || [];
  const [reportDrafts, setReportDrafts] = useState<ReportDraft[]>([
    createEmptyReportDraft(),
  ]);
  const [reportError, setReportError] = useState<string | null>(null);

  const updateReportDraft = (id: string, patch: Partial<ReportDraft>) => {
    setReportDrafts((current) =>
      current.map((draft) =>
        draft.id === id ? { ...draft, ...patch } : draft,
      ),
    );
    setReportError(null);
  };

  const handleReportFilesChange = (id: string, fileList: FileList | null) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const currentDraft = reportDrafts.find((draft) => draft.id === id);
    if (!currentDraft) return;

    const existingKeys = new Set(currentDraft.files.map(getReportFileKey));
    const nextFiles = [...currentDraft.files];
    const otherFileCount = countSelectedReportFiles(
      reportDrafts.filter((draft) => draft.id !== id),
    );

    for (const file of incoming) {
      const validationError = validatePatientReportFile(file);
      if (validationError) {
        setReportError(validationError);
        toast.error(validationError);
        return;
      }

      const key = getReportFileKey(file);
      if (existingKeys.has(key)) continue;

      if (otherFileCount + nextFiles.length >= PATIENT_REPORT_MAX_FILES) {
        const error = `You can upload at most ${PATIENT_REPORT_MAX_FILES} reports.`;
        setReportError(error);
        toast.error(error);
        return;
      }

      existingKeys.add(key);
      nextFiles.push(file);
    }

    updateReportDraft(id, { files: nextFiles });
  };

  const removeReportFile = (id: string, fileKey: string) => {
    const currentDraft = reportDrafts.find((draft) => draft.id === id);
    if (!currentDraft) return;
    updateReportDraft(id, {
      files: currentDraft.files.filter(
        (file) => getReportFileKey(file) !== fileKey,
      ),
    });
  };

  const removeReportDraft = (id: string) => {
    setReportDrafts((current) => {
      const next = current.filter((draft) => draft.id !== id);
      return next.length > 0 ? next : [createEmptyReportDraft()];
    });
    setReportError(null);
  };

  const buildDemographicsPayload = (data: PatientFormData) => {
    const hasDob = Boolean(data.dateOfBirth?.trim());

    if (hasDob) {
      const parsed = parsePatientDateOfBirthInput(data.dateOfBirth!);
      const iso = parsed ? patientDateOfBirthToIso(parsed) : undefined;
      const calculatedAge = iso ? calculateAgeFromDateOfBirth(iso) : null;
      return {
        dateOfBirth: iso,
        age: calculatedAge ?? data.age,
      };
    }

    return {
      dateOfBirth: undefined,
      age: data.age,
    };
  };

  const collectPreviousMedicalReports = ():
    | { reports: PatientMedicalReportUpload[] }
    | { error: string } => {
    if (isEditing) return { reports: [] };

    const filledDrafts = reportDrafts.filter(
      (draft) => !isReportDraftEmpty(draft),
    );
    if (filledDrafts.length === 0) return { reports: [] };

    const selectedFileCount = countSelectedReportFiles(filledDrafts);
    if (selectedFileCount > PATIENT_REPORT_MAX_FILES) {
      const error = `You can upload at most ${PATIENT_REPORT_MAX_FILES} reports.`;
      setReportError(error);
      return { error };
    }

    const reports: PatientMedicalReportUpload[] = [];
    for (const draft of filledDrafts) {
      if (!draft.category) {
        const error = "Select a report category for each report entry.";
        setReportError(error);
        return { error };
      }
      if (draft.files.length === 0) {
        const error = "Upload at least one file for each report entry.";
        setReportError(error);
        return { error };
      }
      for (const file of draft.files) {
        const validationError = validatePatientReportFile(file);
        if (validationError) {
          setReportError(validationError);
          return { error: validationError };
        }
        reports.push({
          category: draft.category,
          file,
          description: draft.description.trim() || undefined,
        });
      }
    }

    setReportError(null);
    return { reports };
  };

  const handleSubmit = async (data: PatientFormData) => {
    const demographics = buildDemographicsPayload(data);
    const collectedReports = collectPreviousMedicalReports();
    if ("error" in collectedReports) {
      toast.error(collectedReports.error);
      return;
    }
    const previousMedicalReports = collectedReports.reports;

    const basePayload = {
      firstName: data.firstName,
      lastName: data.lastName,
      gender: data.gender,
      phoneNumber: data.phoneNumber,
      email: data.email || undefined,
      address: data.address,
      bloodGroup: (data.bloodGroup || undefined) as BloodGroup | undefined,
      ...demographics,
    };

    if (isEditing) {
      await onSubmit(basePayload as UpdatePatientData);
      return;
    }

    await onSubmit({
      ...basePayload,
      previousMedicalReports,
      organizationId: canManageAllOrganizations
        ? data.organizationId
        : scopedOrgId || data.organizationId,
    } as CreatePatientData);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className={
          hasFixedActions
            ? actionsVariant === "dialog"
              ? "space-y-6"
              : "space-y-6 pb-24"
            : "space-y-6"
        }
      >
        <section className="space-y-4">
          <SectionHeading title="Patient Information" />

          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>First Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Enter first name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Enter last name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gender *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {genderOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dateOfBirth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Birth</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder={PATIENT_DOB_INPUT_PLACEHOLDER}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="age"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Age {hasDateOfBirth ? "" : "*"}</FormLabel>
                <FormControl>
                  <Input
                    ref={field.ref}
                    name={field.name}
                    type="number"
                    min={0}
                    max={150}
                    placeholder="Enter age"
                    readOnly={hasDateOfBirth}
                    disabled={hasDateOfBirth}
                    className={hasDateOfBirth ? "bg-slate-50" : undefined}
                    value={field.value ?? ""}
                    onBlur={field.onBlur}
                    onKeyDown={(event) => {
                      if (hasDateOfBirth) return;

                      const controlKeys = [
                        "Backspace",
                        "Delete",
                        "Tab",
                        "ArrowLeft",
                        "ArrowRight",
                        "Home",
                        "End",
                      ];
                      if (controlKeys.includes(event.key)) return;
                      if (event.ctrlKey || event.metaKey) return;
                      if (!/^\d$/.test(event.key)) {
                        event.preventDefault();
                        return;
                      }

                      const currentDigits = sanitizeAgeInput(
                        String(field.value ?? ""),
                      );
                      if (currentDigits.length >= 3) {
                        event.preventDefault();
                      }
                    }}
                    onPaste={(event) => {
                      if (hasDateOfBirth) return;

                      event.preventDefault();
                      const pasted = event.clipboardData.getData("text");
                      const sanitized = sanitizeAgeInput(pasted);
                      field.onChange(
                        sanitized === "" ? undefined : Number(sanitized),
                      );
                    }}
                    onChange={(event) => {
                      const sanitized = sanitizeAgeInput(event.target.value);
                      field.onChange(
                        sanitized === "" ? undefined : Number(sanitized),
                      );
                    }}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  {hasDateOfBirth
                    ? "Calculated automatically from date of birth"
                    : "Enter age if date of birth is unknown"}
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phoneNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number *</FormLabel>
                <FormControl>
                  <Input
                    ref={field.ref}
                    name={field.name}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="Enter Phone Number"
                    maxLength={INDIAN_MOBILE_LENGTH}
                    value={field.value ?? ""}
                    onBlur={field.onBlur}
                    onKeyDown={(event) => {
                      const controlKeys = [
                        "Backspace",
                        "Delete",
                        "Tab",
                        "ArrowLeft",
                        "ArrowRight",
                        "Home",
                        "End",
                      ];
                      if (controlKeys.includes(event.key)) return;
                      if (event.ctrlKey || event.metaKey) return;
                      if (!/^\d$/.test(event.key)) {
                        event.preventDefault();
                      }
                    }}
                    onPaste={(event) => {
                      event.preventDefault();
                      const pasted = event.clipboardData.getData("text");
                      field.onChange(sanitizeIndianPhoneInput(pasted));
                    }}
                    onChange={(event) => {
                      field.onChange(
                        sanitizeIndianPhoneInput(event.target.value),
                      );
                    }}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  10-digit Indian mobile only (starts with 6, 7, 8, or 9).
                  Letters are not allowed.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="bloodGroup"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Blood Group</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select blood group" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {bloodGroupOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="patient@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Street, city, state, postal code"
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        {!isEditing ? (
          <section className="space-y-4">
            <SectionHeading
              title="Previous Medical Reports / Documents"
              description="Upload previous reports, images, and DICOM files. You can select multiple files in one go."
            />

            {reportDrafts.map((draft, index) => (
              <div key={draft.id} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Report {index + 1}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-full px-2 text-muted-foreground"
                    onClick={() => removeReportDraft(draft.id)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Report Category</label>
                  <Select
                    value={draft.category || undefined}
                    onValueChange={(value) =>
                      updateReportDraft(draft.id, {
                        category: value as PatientMedicalReportCategory,
                      })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select report category" />
                    </SelectTrigger>
                    <SelectContent>
                      {PATIENT_MEDICAL_REPORT_CATEGORIES.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Upload Report</label>
                  <input
                    ref={(element) => {
                      fileInputRefs.current[draft.id] = element;
                    }}
                    type="file"
                    accept={PATIENT_REPORT_ACCEPT}
                    multiple
                    className="sr-only"
                    onChange={(event) => {
                      handleReportFilesChange(draft.id, event.target.files);
                      event.target.value = "";
                    }}
                  />
                  {draft.files.length > 0 ? (
                    <div className="space-y-2">
                      {draft.files.map((file) => {
                        const fileKey = getReportFileKey(file);
                        return (
                          <div
                            key={fileKey}
                            className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {file.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatPatientReportFileType(file.name)} ·{" "}
                                {formatPatientReportFileSize(file.size)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="rounded-full"
                              onClick={() =>
                                removeReportFile(draft.id, fileKey)
                              }
                            >
                              Remove file
                            </Button>
                          </div>
                        );
                      })}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() =>
                          fileInputRefs.current[draft.id]?.click()
                        }
                      >
                        Add more files
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-primary/40 hover:bg-primary/5"
                      onClick={() => fileInputRefs.current[draft.id]?.click()}
                    >
                      <Upload className="h-5 w-5 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        Choose files to upload
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {PATIENT_REPORT_ALLOWED_TYPES_HINT}
                      </span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Report Description
                  </label>
                  <Textarea
                    rows={3}
                    placeholder='Optional, e.g. "Previous MRI scan report for back pain."'
                    value={draft.description}
                    onChange={(event) =>
                      updateReportDraft(draft.id, {
                        description: event.target.value,
                      })
                    }
                  />
                </div>
              </div>
            ))}

            {reportError ? (
              <p className="text-sm text-destructive">{reportError}</p>
            ) : null}

            <Button
              type="button"
              variant="outline"
              className="w-full rounded-full"
              disabled={
                countSelectedReportFiles(reportDrafts) >= PATIENT_REPORT_MAX_FILES
              }
              onClick={() =>
                setReportDrafts((current) => [
                  ...current,
                  createEmptyReportDraft(),
                ])
              }
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Another Report
            </Button>
          </section>
        ) : null}

        {!isEditing && (
          <section className="space-y-4">
            <SectionHeading title="" />
            <FormField
              control={form.control}
              name="organizationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization *</FormLabel>
                  {canManageAllOrganizations ? (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select organization" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {organizations.map((org) => {
                          const orgId = getOrganizationOptionId(org);
                          return (
                            <SelectItem key={orgId} value={orgId}>
                              {org.name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  ) : (
                    <FormControl>
                      <Input
                        disabled
                        value={scopedOrgName || "Current workspace"}
                      />
                    </FormControl>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>
        )}

        {isEditing && initialData?.patientCode && (
          <FormItem>
            <FormLabel>Patient Code</FormLabel>
            <FormControl>
              <Input
                readOnly
                disabled
                value={initialData.patientCode}
                className="bg-slate-50 font-mono"
              />
            </FormControl>
            <p className="text-xs text-muted-foreground">
              Auto-generated and cannot be changed
            </p>
          </FormItem>
        )}

        {hasFixedActions && onCancel ? (
          <FixedFormActions
            onCancel={onCancel}
            cancelLabel={cancelLabel}
            submitLabel={submitLabel}
            loadingLabel="Saving..."
            isLoading={isLoading}
            variant={actionsVariant}
            submitClassName="rounded-full bg-primary text-primary-foreground hover:opacity-90"
          />
        ) : (
          <Button
            type="submit"
            className="w-full rounded-full bg-primary text-primary-foreground hover:opacity-90"
            disabled={isLoading}
          >
            {isLoading ? "Saving..." : submitLabel}
          </Button>
        )}
      </form>
    </Form>
  );
}
