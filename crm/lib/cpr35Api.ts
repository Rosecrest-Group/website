"use client";

import { request } from "@/crm/lib/api";
import type {
  AccountTermsVersion,
  ChecklistItem,
  Cpr35Meta,
  Cpr35Summary,
  JobParty,
  SimpleTag,
  TermEntry,
  TermKey,
} from "@/crm/types/cpr35";

export type Cpr35Message = {
  id: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  direction: "INBOUND" | "OUTBOUND";
  fromAddress: string;
  toAddress: string;
  subject: string | null;
  preview: string;
  status: string;
  createdAt: string;
  sentAt: string | null;
};

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

const job = (id: string, path = "") => `/cpr35/jobs/${encodeURIComponent(id)}${path}`;

export const cpr35Api = {
  meta: () => request<Cpr35Meta>("/cpr35/meta"),
  messages: (jobId: string) => request<{ items: Cpr35Message[] }>(job(jobId, "/messages")),
  summary: (params?: Record<string, string>) =>
    request<Cpr35Summary>(`/cpr35/summary${params ? `?${new URLSearchParams(params)}` : ""}`),

  addJobTag: (jobId: string, payload: { tagId?: string; name?: string }) =>
    request<{ tags: SimpleTag[] }>(job(jobId, "/tags"), json("POST", payload)),
  removeJobTag: (jobId: string, tagId: string) =>
    request<{ tags: SimpleTag[] }>(job(jobId, `/tags/${tagId}`), json("DELETE")),

  raiseFlag: (jobId: string, payload: { type: string; reason?: string }) =>
    request<unknown>(job(jobId, "/flags"), json("POST", payload)),
  clearFlag: (jobId: string, flagId: string, note?: string) =>
    request<unknown>(job(jobId, `/flags/${flagId}/clear`), json("POST", { note })),

  addChecklistItem: (jobId: string, payload: { label?: string; essential?: boolean; loadDefaults?: boolean }) =>
    request<{ items: ChecklistItem[] }>(job(jobId, "/checklist"), json("POST", payload)),
  updateChecklistItem: (jobId: string, itemId: string, payload: Partial<ChecklistItem>) =>
    request<ChecklistItem>(job(jobId, `/checklist/${itemId}`), json("PATCH", payload)),
  deleteChecklistItem: (jobId: string, itemId: string) =>
    request<unknown>(job(jobId, `/checklist/${itemId}`), json("DELETE")),
  sendOutstandingDocuments: (jobId: string) =>
    request<unknown>(job(jobId, "/send-outstanding-documents"), json("POST")),

  addParty: (jobId: string, payload: Omit<JobParty, "id">) => request<JobParty>(job(jobId, "/parties"), json("POST", payload)),
  updateParty: (jobId: string, partyId: string, payload: Partial<JobParty>) =>
    request<JobParty>(job(jobId, `/parties/${partyId}`), json("PATCH", payload)),
  deleteParty: (jobId: string, partyId: string) => request<unknown>(job(jobId, `/parties/${partyId}`), json("DELETE")),

  requestAccess: (jobId: string) => request<unknown>(job(jobId, "/access/request"), json("POST")),
  accessAgreed: (jobId: string, note?: string) => request<unknown>(job(jobId, "/access/agreed"), json("POST", { note })),

  confirmInspection: (jobId: string) => request<unknown>(job(jobId, "/inspection/confirm"), json("POST")),
  cancelInspection: (jobId: string, reason: string, notifyClient: boolean) =>
    request<unknown>(job(jobId, "/inspection/cancel"), json("POST", { reason, notifyClient })),
  unsuccessfulAccess: (jobId: string, reason: string) =>
    request<unknown>(job(jobId, "/inspection/unsuccessful"), json("POST", { reason })),
  updateInspection: (jobId: string, inspectionId: string, payload: { feeDecision?: string | null }) =>
    request<unknown>(job(jobId, `/inspections/${inspectionId}`), json("PATCH", payload)),

  decideQc: (
    jobId: string,
    payload: { decision: "APPROVED" | "RETURNED"; comments?: string; amendmentDeadline?: string; documentId?: string }
  ) => request<unknown>(job(jobId, "/qc"), json("POST", payload)),

  acceptInstruction: (jobId: string) =>
    request<{ matterReady: boolean; acknowledged?: boolean; gate: { message: string } | null }>(job(jobId, "/accept"), json("POST")),
  overrideTerms: (jobId: string, override: Record<string, TermEntry>, reason: string) =>
    request<unknown>(job(jobId, "/terms-override"), json("PUT", { override, reason })),

  addPostReportRequest: (
    jobId: string,
    payload: { type: string; description: string; feeRequired: boolean; feeAmount?: number }
  ) => request<unknown>(job(jobId, "/post-report"), json("POST", payload)),
  updatePostReportRequest: (jobId: string, requestId: string, payload: { status?: string; feeStatus?: string; closeNote?: string }) =>
    request<unknown>(job(jobId, `/post-report/${requestId}`), json("PATCH", payload)),
  openLinkedMatter: (jobId: string, requestId: string) =>
    request<{ id: string; jobNumber: string }>(job(jobId, `/post-report/${requestId}/linked-matter`), json("POST")),

  createMatter: (payload: Record<string, unknown>) =>
    request<{ id: string; jobNumber: string }>("/cpr35/matters", json("POST", payload)),
  openB2bMatterFromLead: (leadId: string, payload: { accountId: string; propertyAddress?: string; propertyPostcode?: string; clientReference?: string }) =>
    request<{ id: string; jobNumber: string }>(`/cpr35/leads/${leadId}/b2b-matter`, json("POST", payload)),
  updateLeadMatter: (leadId: string, payload: { matterType?: string | null; matterTypeOther?: string | null; scopeSummary?: string | null }) =>
    request<unknown>(`/cpr35/leads/${leadId}`, json("PATCH", payload)),

  createClientAccount: (payload: Record<string, unknown>) => request<{ id: string }>("/companies", json("POST", payload)),
  updateClientAccount: (id: string, payload: Record<string, unknown>) =>
    request<unknown>(`/companies/${id}/client`, json("PATCH", payload)),
  addAccountTag: (id: string, payload: { tagId?: string; name?: string }) =>
    request<{ tags: SimpleTag[] }>(`/companies/${id}/tags`, json("POST", payload)),
  removeAccountTag: (id: string, tagId: string) =>
    request<{ tags: SimpleTag[] }>(`/companies/${id}/tags/${tagId}`, json("DELETE")),
  accountTerms: (id: string) =>
    request<{ current: AccountTermsVersion | null; history: AccountTermsVersion[]; termKeys: TermKey[] }>(`/companies/${id}/terms`),
  saveAccountTerms: (id: string, payload: Record<string, unknown>) =>
    request<AccountTermsVersion>(`/companies/${id}/terms`, json("POST", payload)),
};
