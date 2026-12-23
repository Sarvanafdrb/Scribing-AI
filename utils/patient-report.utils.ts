import {
  PATIENT_MEDICAL_REPORT_CATEGORIES,
  type PatientMedicalReportCategory,
} from "@/types/patient.types";

export const PATIENT_REPORT_MAX_BYTES = 10 * 1024 * 1024;
export const PATIENT_REPORT_MAX_FILES = 25;

export const PATIENT_REPORT_ACCEPT =
  ".pdf,.doc,.docx,.txt,.rtf,.odt,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tif,.tiff,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/png,image/jpeg,image/gif,image/webp,image/bmp,image/tiff";

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".rtf",
  ".odt",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".bmp",
  ".tif",
  ".tiff",
]);

export const getPatientReportCategoryLabel = (
  category?: string,
): string =>
  PATIENT_MEDICAL_REPORT_CATEGORIES.find((item) => item.value === category)
    ?.label || category || "Other";

export const getFileExtension = (fileName: string) => {
  const match = fileName.toLowerCase().match(/(\.[a-z0-9]+)$/);
  return match?.[1] || "";
};

export const formatPatientReportFileType = (fileName: string, mimeType?: string) => {
  const extension = getFileExtension(fileName).replace(".", "").toUpperCase();
  if (extension) return extension;
  if (mimeType?.includes("/")) return mimeType.split("/")[1]?.toUpperCase() || "FILE";
  return "FILE";
};

export const formatPatientReportFileSize = (bytes?: number) => {
  if (!bytes || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const validatePatientReportFile = (file: File): string | null => {
  const extension = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return "Unsupported file type. Allowed: PDF, DOC, DOCX, TXT, PNG, JPG, JPEG, and other common document/image formats.";
  }
  if (file.size > PATIENT_REPORT_MAX_BYTES) {
    return "Each report must be 10MB or smaller.";
  }
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  return null;
};

export const isPatientMedicalReportCategory = (
  value: string,
): value is PatientMedicalReportCategory =>
  PATIENT_MEDICAL_REPORT_CATEGORIES.some((item) => item.value === value);

const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".bmp",
  ".tif",
  ".tiff",
]);

export const isPdfPatientReport = (fileName: string, mimeType?: string) => {
  const extension = getFileExtension(fileName);
  return extension === ".pdf" || mimeType === "application/pdf";
};

export const isImagePatientReport = (fileName: string, mimeType?: string) => {
  const extension = getFileExtension(fileName);
  return (
    IMAGE_EXTENSIONS.has(extension) || Boolean(mimeType?.startsWith("image/"))
  );
};

export const canPreviewPatientReport = (fileName: string, mimeType?: string) =>
  isPdfPatientReport(fileName, mimeType) ||
  isImagePatientReport(fileName, mimeType);

export const filterPatientReportsByCategory = <
  T extends { category?: string },
>(
  reports: T[],
  category?: string | null,
) => {
  if (!category || category === "all") return reports;
  return reports.filter((report) => report.category === category);
};

export const readPatientReportErrorMessage = async (
  error: unknown,
  fallback = "Failed to open medical report",
) => {
  const err = error as {
    response?: { data?: { message?: string } | Blob };
    message?: string;
  };
  const data = err?.response?.data;
  if (data && typeof data === "object" && "message" in data && data.message) {
    return String(data.message);
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed?.message) return parsed.message;
    } catch {
      // Keep the fallback when the error body is not JSON.
    }
  }
  return err?.message || fallback;
};
