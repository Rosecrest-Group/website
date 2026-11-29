import type { UserRole } from "@/crm/types";

export const MATTER_TYPE_OPTIONS = [
  { value: "HOUSING_DISREPAIR", label: "Housing Disrepair / Housing Conditions" },
  { value: "CONTRACTOR_WORKS", label: "Defective / Incomplete Contractor Works" },
  { value: "NEIGHBOUR_DISPUTE", label: "Neighbour / Property Dispute" },
  { value: "OTHER", label: "Other Building-Related Dispute" },
] as const;

export const CAPACITY_OPTIONS = [
  { value: "CLAIMANT", label: "Claimant" },
  { value: "DEFENDANT", label: "Defendant" },
  { value: "JOINT", label: "Joint" },
  { value: "SJE", label: "Single joint expert" },
  { value: "OTHER", label: "Other" },
] as const;

export const PARTY_ROLE_OPTIONS = [
  { value: "INSTRUCTING_CLIENT", label: "Instructing client" },
  { value: "SOLICITOR", label: "Solicitor" },
  { value: "TENANT_OCCUPIER", label: "Tenant / occupier" },
  { value: "LANDLORD", label: "Landlord" },
  { value: "MANAGING_AGENT", label: "Managing agent" },
  { value: "CONTRACTOR", label: "Contractor" },
  { value: "NEIGHBOUR_OTHER", label: "Neighbour / other party" },
  { value: "ACCESS_CONTACT", label: "Access contact" },
] as const;

export const CONFLICTS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "CLEAR", label: "Clear" },
  { value: "CONFLICT", label: "Conflict found" },
  { value: "NOT_REQUIRED", label: "Not required" },
] as const;

export const FLAG_LABELS: Record<string, string> = {
  INTAKE_INCOMPLETE: "Intake incomplete",
  INFORMATION_REQUIRED: "Information required",
  DOCUMENTS_OUTSTANDING: "Documents outstanding",
  AWAITING_ACCESS: "Awaiting access",
  REBOOKING_REQUIRED: "Rebooking required",
  UNSUCCESSFUL_ACCESS: "Unsuccessful access",
  SCOPE_CLARIFICATION_REQUIRED: "Scope clarification required",
  DATA_UPLOAD_INCOMPLETE: "Data upload incomplete",
  INTERNAL_DEADLINE_AT_RISK: "Internal deadline at risk",
  INTERNAL_DEADLINE_OVERDUE: "Internal deadline overdue",
  CLIENT_DEADLINE_AT_RISK: "Client deadline at risk",
  CLIENT_DEADLINE_OVERDUE: "Client deadline overdue",
  QC_AMENDMENTS_REQUIRED: "QC amendments required",
  REPORT_SEND_FAILED: "Report send failed",
};

/** Flags staff raise by hand; the rest come from the system. */
export const MANUAL_FLAGS = ["INFORMATION_REQUIRED", "DOCUMENTS_OUTSTANDING", "SCOPE_CLARIFICATION_REQUIRED"] as const;

const RED_FLAGS = new Set([
  "UNSUCCESSFUL_ACCESS",
  "INTERNAL_DEADLINE_OVERDUE",
  "CLIENT_DEADLINE_OVERDUE",
  "REPORT_SEND_FAILED",
]);

export function flagTone(type: string): string {
  return RED_FLAGS.has(type)
    ? "border-red-200 bg-red-50 text-red-700"
    : "border-amber-200 bg-amber-50 text-amber-800";
}

export const CHECKLIST_STATUS_OPTIONS = [
  { value: "REQUESTED", label: "Requested" },
  { value: "RECEIVED", label: "Received" },
  { value: "NOT_AVAILABLE", label: "Not available" },
  { value: "NOT_REQUIRED", label: "Not required" },
] as const;

export const POST_REPORT_TYPES = [
  { value: "CLARIFICATION", label: "Clarification" },
  { value: "DOCUMENT_REVIEW", label: "Further document review" },
  { value: "ADDENDUM", label: "Addendum" },
  { value: "REINSPECTION", label: "Reinspection" },
  { value: "FURTHER_ADVICE", label: "Further advice" },
  { value: "NEW_INSTRUCTION", label: "New instruction" },
] as const;

export function labelFrom<T extends { value: string; label: string }>(options: readonly T[], value?: string | null) {
  if (!value) return "";
  return options.find((o) => o.value === value)?.label ?? value;
}

export const isOpsRole = (role: UserRole | null) => role === "OPS" || role === "ADMIN" || role === "SUPER_ADMIN";
export const isQcDecider = (role: UserRole | null) => role === "QC" || role === "ADMIN" || role === "SUPER_ADMIN";
export const canEditTerms = (role: UserRole | null) =>
  role === "OPS" || role === "FINANCE" || role === "ADMIN" || role === "SUPER_ADMIN";
export const canOverrideTerms = (role: UserRole | null) => role === "FINANCE" || role === "ADMIN" || role === "SUPER_ADMIN";

export function formatDate(value?: string | null, withTime = false): string {
  if (!value) return "—";
  const d = new Date(value);
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Europe/London",
  });
}
