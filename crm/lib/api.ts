"use client";



import type {

  ApiUser,

  CreateLeadPayload,
  CreateLeadResult,
  LeadDuplicateMatch,

  Customer,

  DashboardAiCrawlers,

  DashboardFinance,

  DashboardOps,

  DashboardPeriod,

  DashboardSla,

  DashboardSales,

  InboxThread,

  Job,

  JobDocument,

  Lead,

  LeadDetail,
  LeadThreadPage,

  LeadTag,
  SurveyType,

  Message,

  MessageTemplate,

  NextWorkflowStep,

  Paginated,

  SurveyLevel,

  SnaggingItem,

  WebhookEventSummary,

  WorkflowDetail,

  WorkflowSummary,

  WorkflowVersion,

  AdminUserSummary,
  AuditLogEntry,

  DialpadIntegrationStatus,
  RokochatIntegrationStatus,
  RokochatLeadHandling,
  RokochatSecretState,
  DialpadConfig,
  DialpadCallInitiateResult,
  DialpadCallsResult,

  InternalConversationSummary,

  InternalMessageItem,
  MessageReaction,

  MentionSuggestion,

  UserNotificationItem,
  ChatSearchResults,
  ReadReceiptDetail,

  Task,
  CreateTaskPayload,
  UpdateTaskPayload,
  DashboardMyTasks,
  SmsConfig,
  SalesIgniterNote,
  SalesIgniterContact,
  SalesIgniterContactSummary,
  SalesIgniterConversation,
  SalesIgniterMessage,
  SalesIgniterOpportunity,
  SalesIgniterPipeline,
  LegacyTeamConnectCall,
  LegacyTeamConnectSummary,
  LegacyTeamConnectThread,
  LegacyTeamConnectThreadDetail,
  DumpOpportunitySyncChunkResult,
  DumpOpportunitySyncResult,
  DumpOpportunitySyncStatus,
  DumpContactSyncChunkResult,
  DumpContactSyncStatus,
  DumpInboxThreadsSyncChunkResult,
  DumpInboxMessagesSyncChunkResult,
  DumpInboxSyncStatus,

} from "@/crm/types";

import { clearRememberMe, getRememberMe, setRememberMe } from "./auth";
import { clearCrmSession, markCrmSession } from "./session";



const API_BASE = process.env.NEXT_PUBLIC_CRM_API_URL ?? "/api/v1";



type ApiResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string; details?: unknown } };



export async function request<T>(

  path: string,

  options: RequestInit = {},

  retry = true

): Promise<T> {

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: Record<string, string> = {

    ...(isFormData ? {} : { "Content-Type": "application/json" }),

    ...(options.headers as Record<string, string>),

  };



  const res = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: "include" });

  const text = await res.text();
  let json: ApiResult<T>;
  try {
    json = JSON.parse(text) as ApiResult<T>;
  } catch {
    const preview = text.trim().slice(0, 160);
    throw new Error(
      res.ok
        ? "Invalid API response"
        : `Request failed (${res.status})${preview ? `: ${preview}` : ""}`
    );
  }



  if (!json.ok) {

    if (json.error.code === "UNAUTHORIZED" && retry) {

      const refreshed = await refreshSession();

      if (refreshed) return request<T>(path, options, false);

      await clearCrmSession();
      clearRememberMe();

      if (typeof window !== "undefined") window.location.href = "/crm/login";

    }

    const err = new Error(json.error.message) as Error & { code?: string; details?: unknown };
    err.code = json.error.code;
    if (json.error.details !== undefined) err.details = json.error.details;
    throw err;

  }



  return json.data;

}



export async function login(email: string, password: string, rememberMe = true) {

  setRememberMe(rememberMe);

  const res = await fetch(`${API_BASE}/auth/login`, {

    method: "POST",

    headers: { "Content-Type": "application/json" },

    credentials: "include",

    body: JSON.stringify({ email, password, rememberMe }),

  });

  const json = (await res.json()) as ApiResult<{

    user: ApiUser;

    requires2fa?: boolean;

    factorId?: string;

    challengeId?: string;

  }>;

  if (!json.ok) throw new Error(json.error.message);

  if (!json.data.requires2fa) {
    await markCrmSession(rememberMe);
  }

  return json.data;

}



export async function requestForgotPassword(email: string) {

  const res = await fetch(`${API_BASE}/auth/forgot-password`, {

    method: "POST",

    headers: { "Content-Type": "application/json" },

    body: JSON.stringify({ email }),

  });

  const json = (await res.json()) as ApiResult<{ sent: boolean }>;

  if (!json.ok) throw new Error(json.error.message);

  return json.data;

}



export async function resetPassword(accessToken: string, refreshToken: string, password: string) {

  const res = await fetch(`${API_BASE}/auth/reset-password`, {

    method: "POST",

    headers: { "Content-Type": "application/json" },

    body: JSON.stringify({ accessToken, refreshToken, password }),

  });

  const json = (await res.json()) as ApiResult<{ reset: boolean }>;

  if (!json.ok) throw new Error(json.error.message);

  return json.data;

}

export async function acceptInvite(tokenHash: string, type: "invite" | "recovery", password: string) {
  const res = await fetch(`${API_BASE}/auth/accept-invite`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tokenHash, type, password }),
  });
  const json = (await res.json()) as ApiResult<{ accepted: boolean }>;
  if (!json.ok) throw new Error(json.error.message);
  return json.data;
}

export async function acceptCrmInvite(inviteToken: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/accept-invite`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inviteToken, password }),
  });
  const json = (await res.json()) as ApiResult<{ accepted: boolean }>;
  if (!json.ok) throw new Error(json.error.message);
  return json.data;
}



export async function refreshSession(): Promise<boolean> {

  try {

    const res = await fetch(`${API_BASE}/auth/refresh`, {

      method: "POST",

      credentials: "include",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ rememberMe: getRememberMe() }),

    });

    const json = (await res.json()) as ApiResult<{ refreshed: boolean }>;

    if (!json.ok) return false;

    await markCrmSession(getRememberMe());

    return true;

  } catch {

    return false;

  }

}



export async function logout() {
  const { clearCurrentUserCache } = await import("@/crm/lib/currentUserCache");

  try {
    await fetch(`${API_BASE}/auth/logout`, { method: "POST", credentials: "include" });
  } catch {
    // ignore network errors during logout
  }

  clearCurrentUserCache();
  await clearCrmSession();
  clearRememberMe();

  if (typeof window !== "undefined") window.location.href = "/crm/login";

}

async function getMeCached(force = false): Promise<ApiUser> {
  const { getOrFetchCurrentUser } = await import("@/crm/lib/currentUserCache");
  return getOrFetchCurrentUser(() => request<ApiUser>("/auth/me"), force);
}

const MAX_JOB_DOCUMENT_BYTES = 50 * 1024 * 1024;

async function uploadFileToSignedUrl(signedUrl: string, file: File): Promise<void> {
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file, file.name);
  const res = await fetch(signedUrl, {
    method: "PUT",
    body,
    headers: { "x-upsert": "false" },
  });
  if (res.ok) return;
  const preview = (await res.text()).trim().slice(0, 180);
  if (res.status === 413) {
    throw new Error("File is too large. Maximum size is 50 MB.");
  }
  throw new Error(`Could not upload the file (${res.status})${preview ? `: ${preview}` : ""}`);
}

async function cacheMe(user: ApiUser): Promise<ApiUser> {
  const { setCachedCurrentUser } = await import("@/crm/lib/currentUserCache");
  setCachedCurrentUser(user);
  return user;
}

export const api = {

  getMe: (opts?: { force?: boolean }) => getMeCached(opts?.force ?? false),

  updateProfile: (payload: { fullName?: string; phone?: string | null }) =>
    request<ApiUser>("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }).then(cacheMe),

  uploadAvatar: (image: string) =>
    request<ApiUser>("/auth/me/avatar", {
      method: "POST",
      body: JSON.stringify({ image }),
    }).then(cacheMe),

  removeAvatar: () =>
    request<ApiUser>("/auth/me/avatar", {
      method: "DELETE",
    }).then(cacheMe),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ changed: boolean }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getDashboard: (period: DashboardPeriod = "30d") =>
    request<DashboardSales>(`/dashboards/sales?period=${period}`),

  getDashboardAiCrawlers: (period: DashboardPeriod = "30d") =>
    request<DashboardAiCrawlers>(`/dashboards/ai-crawlers?period=${period}`),

  getDashboardOps: () => request<DashboardOps>("/dashboards/ops"),

  getDashboardSla: () => request<DashboardSla>("/dashboards/sla"),

  getDashboardFinance: (days = 30) => request<DashboardFinance>(`/dashboards/finance?days=${days}`),

  runSlaMonitor: () => request<{ processed: number; checked: number }>("/dashboards/sla/run-monitor", { method: "POST" }),

  downloadExport: async (type: string) => {
    const res = await fetch(`${API_BASE}/dashboards/export/${type}`, {
      credentials: "include",
    });
    if (!res.ok) throw new Error("Export failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  listWebhookEvents: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params)}` : "";
    return request<Paginated<WebhookEventSummary>>(`/admin/webhook-events${qs}`);
  },

  getWebhookEvent: (id: string) => request<WebhookEventSummary>(`/admin/webhook-events/${id}`),

  replayWebhookEvent: (id: string, mode: "dry-run" | "safe" | "full") =>
    request<unknown>(`/admin/webhook-events/${id}/replay?mode=${mode}`, { method: "POST" }),

  getWebhookValidationSummary: (days = 1) =>
    request<{ since: string; items: { provider: string; count: number }[] }>(
      `/admin/webhook-events/validation-summary?days=${days}`
    ),

  runWebhookArchive: () =>
    request<{ archived: number }>("/admin/webhook-events/archive-run", { method: "POST" }),

  getDialpadIntegrationStatus: () => request<DialpadIntegrationStatus>("/admin/integrations/dialpad"),

  getRokochatIntegration: () => request<RokochatIntegrationStatus>("/admin/integrations/rokochat"),

  updateRokochatLeadHandling: (payload: Partial<RokochatLeadHandling>) =>
    request<RokochatLeadHandling>("/admin/integrations/rokochat/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  saveRokochatSecret: (secret: string) =>
    request<RokochatSecretState>("/admin/integrations/rokochat/secret", {
      method: "PUT",
      body: JSON.stringify({ secret }),
    }),

  removeRokochatSecret: () =>
    request<RokochatSecretState>("/admin/integrations/rokochat/secret", { method: "DELETE" }),

  getDialpadConfig: () => request<DialpadConfig>("/dialpad/config"),

  listDialpadCalls: (
    params?: {
      page?: number;
      limit?: number;
      query?: string;
      direction?: "inbound" | "outbound";
      status?: "all" | "missed" | "answered" | "voicemail" | "live";
      mine?: boolean;
    },
    init?: RequestInit
  ) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.query) qs.set("query", params.query);
    if (params?.direction) qs.set("direction", params.direction);
    if (params?.status && params.status !== "all") qs.set("status", params.status);
    if (params?.mine) qs.set("mine", "true");
    const q = qs.toString();
    return request<DialpadCallsResult>(`/dialpad/calls${q ? `?${q}` : ""}`, init);
  },

  initiateDialpadCall: (payload: { to: string; leadId?: string; jobId?: string }) =>
    request<DialpadCallInitiateResult>("/dialpad/calls/initiate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  syncLeadCallsFromDialpad: (leadId: string) =>
    request<{ synced: number; deduped: number; total?: number; skipped?: boolean }>(
      `/dialpad/calls/sync/${leadId}`,
      { method: "POST" }
    ),

  fetchDialpadCallRecording: async (activityId: string) => {
    const res = await fetch(`${API_BASE}/dialpad/calls/${activityId}/recording`, {
      credentials: "include",
    });
    if (!res.ok) throw new Error("Recording unavailable");
    return res.blob();
  },

  linkDialpadUser: (dialpadUserId: string) =>
    request<ApiUser>("/dialpad/me/link", {
      method: "PATCH",
      body: JSON.stringify({ dialpadUserId }),
    }),

  getDataDumpStatus: () =>
    request<{
      configured: boolean;
      tokenConfigured: boolean;
      locationConfigured: boolean;
      requiredScopes: Array<{ scope: string; usedFor: string; endpoints: readonly string[] }>;
    }>("/data-dump/status"),

  listSalesIgniterContacts: (params?: { query?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.query) qs.set("query", params.query);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return request<{
      contacts: SalesIgniterContactSummary[];
      total: number;
      page: number;
      limit: number;
    }>(`/data-dump/contacts${q ? `?${q}` : ""}`);
  },

  getSalesIgniterContact: (contactId: string) =>
    request<{ contact: SalesIgniterContact }>(
      `/data-dump/contacts/${encodeURIComponent(contactId)}`
    ),

  getSalesIgniterContactNotes: (contactId: string) =>
    request<{ contactId: string; notes: SalesIgniterNote[] }>(
      `/data-dump/contacts/${encodeURIComponent(contactId)}/notes`
    ),

  getSalesIgniterContactMessages: (contactId: string) =>
    request<{
      contactId: string;
      conversations: SalesIgniterConversation[];
      messages: SalesIgniterMessage[];
    }>(`/data-dump/contacts/${encodeURIComponent(contactId)}/messages`),

  listDumpContacts: () =>
    request<{
      contacts: SalesIgniterContactSummary[];
      total: number;
      sync: DumpContactSyncStatus;
    }>("/data-dump/contacts/db"),

  getDumpContactSyncStatus: () =>
    request<DumpContactSyncStatus>("/data-dump/contacts/sync/status"),

  syncDumpContacts: (params?: { page?: number; reset?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.reset) qs.set("reset", "true");
    const q = qs.toString();
    return request<DumpContactSyncChunkResult>(
      `/data-dump/contacts/sync${q ? `?${q}` : ""}`,
      { method: "POST" }
    );
  },

  listSalesIgniterOpportunities: (params?: {
    query?: string;
    limit?: number;
    startAfterId?: string;
    startAfter?: number;
    contactId?: string;
    status?: string;
    all?: boolean;
    mapStages?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.query) qs.set("query", params.query);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.startAfterId) qs.set("startAfterId", params.startAfterId);
    if (params?.startAfter != null) qs.set("startAfter", String(params.startAfter));
    if (params?.contactId) qs.set("contactId", params.contactId);
    if (params?.status) qs.set("status", params.status);
    if (params?.all) qs.set("all", "true");
    if (params?.mapStages === false) qs.set("mapStages", "false");
    const q = qs.toString();
    return request<{
      opportunities: SalesIgniterOpportunity[];
      total: number;
      startAfterId?: string | null;
      startAfter?: number | null;
      limit?: number;
      fetchedAll?: boolean;
      pagesFetched?: number;
      pipelines?: SalesIgniterPipeline[];
      stageLookup?: Record<string, { stageName: string; pipelineName: string }>;
    }>(`/data-dump/opportunities${q ? `?${q}` : ""}`);
  },

  getSalesIgniterOpportunity: (opportunityId: string) =>
    request<{ opportunity: SalesIgniterOpportunity }>(
      `/data-dump/opportunities/${encodeURIComponent(opportunityId)}`
    ),

  listDumpOpportunities: () =>
    request<{
      opportunities: SalesIgniterOpportunity[];
      total: number;
      sync: DumpOpportunitySyncStatus;
    }>("/data-dump/opportunities/db"),

  getDumpOpportunitySyncStatus: () =>
    request<DumpOpportunitySyncStatus>("/data-dump/opportunities/sync/status"),

  syncDumpOpportunities: (params?: {
    startAfterId?: string;
    startAfter?: number;
    reset?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.startAfterId) qs.set("startAfterId", params.startAfterId);
    if (params?.startAfter != null) qs.set("startAfter", String(params.startAfter));
    if (params?.reset) qs.set("reset", "true");
    const q = qs.toString();
    return request<DumpOpportunitySyncChunkResult>(
      `/data-dump/opportunities/sync${q ? `?${q}` : ""}`,
      { method: "POST" }
    );
  },

  listSalesIgniterPipelines: () =>
    request<{
      pipelines: SalesIgniterPipeline[];
      stageLookup: Record<string, { stageName: string; pipelineName: string }>;
    }>("/data-dump/pipelines"),

  listSalesIgniterInboxThreads: (params?: {
    query?: string;
    limit?: number;
    startAfterDate?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.query) qs.set("query", params.query);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.startAfterDate) qs.set("startAfterDate", params.startAfterDate);
    const q = qs.toString();
    return request<{
      threads: SalesIgniterConversation[];
      limit: number;
    }>(`/data-dump/inbox${q ? `?${q}` : ""}`);
  },

  listDumpInboxThreads: (params?: { page?: number; limit?: number; query?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.query) qs.set("query", params.query);
    const q = qs.toString();
    return request<{
      threads: SalesIgniterConversation[];
      total: number;
      page: number;
      limit: number;
      hasMore: boolean;
      sync: DumpInboxSyncStatus | null;
    }>(`/data-dump/inbox/db${q ? `?${q}` : ""}`);
  },

  getDumpInboxSyncStatus: () =>
    request<DumpInboxSyncStatus>("/data-dump/inbox/sync/status"),

  syncDumpInboxThreads: (params?: { startAfterDate?: string; reset?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.startAfterDate) qs.set("startAfterDate", params.startAfterDate);
    if (params?.reset) qs.set("reset", "true");
    const q = qs.toString();
    return request<DumpInboxThreadsSyncChunkResult>(
      `/data-dump/inbox/sync/threads${q ? `?${q}` : ""}`,
      { method: "POST" }
    );
  },

  syncDumpInboxMessages: (params?: { reset?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.reset) qs.set("reset", "true");
    const q = qs.toString();
    return request<DumpInboxMessagesSyncChunkResult>(
      `/data-dump/inbox/sync/messages${q ? `?${q}` : ""}`,
      { method: "POST" }
    );
  },

  listDumpConversationMessages: (
    conversationId: string,
    params?: { limit?: number; before?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.before) qs.set("before", params.before);
    const q = qs.toString();
    return request<{
      conversationId: string;
      messages: SalesIgniterMessage[];
      hasMore: boolean;
      oldestDateAdded: string | null;
    }>(
      `/data-dump/inbox/db/${encodeURIComponent(conversationId)}/messages${q ? `?${q}` : ""}`
    );
  },

  getSalesIgniterConversationMessages: (conversationId: string) =>
    request<{ conversationId: string; messages: SalesIgniterMessage[] }>(
      `/data-dump/conversations/${encodeURIComponent(conversationId)}/messages`
    ),

  getLegacyTeamConnectSummary: () =>
    request<LegacyTeamConnectSummary>("/legacy/teamconnect/summary"),

  listLegacyTeamConnectThreads: (params?: { page?: number; limit?: number; query?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.query) qs.set("query", params.query);
    const q = qs.toString();
    return request<{
      threads: LegacyTeamConnectThread[];
      page: number;
      limit: number;
      hasMore: boolean;
    }>(`/legacy/teamconnect/sms/threads${q ? `?${q}` : ""}`);
  },

  getLegacyTeamConnectThread: (peerNumber: string) =>
    request<LegacyTeamConnectThreadDetail>(
      `/legacy/teamconnect/sms/threads/${encodeURIComponent(peerNumber)}`
    ),

  listLegacyTeamConnectCalls: () =>
    request<{ calls: LegacyTeamConnectCall[] }>("/legacy/teamconnect/calls"),

  getLegacyTeamConnectRecordingUrl: (callId: string) =>
    request<{ url: string; expiresInSeconds: number }>(
      `/legacy/teamconnect/calls/${encodeURIComponent(callId)}/recording`
    ),

  listAdminUsers: (includeInactive = false) =>
    request<{ items: AdminUserSummary[] }>(
      `/admin/users${includeInactive ? "?includeInactive=true" : ""}`
    ),

  inviteTeamUser: (payload: {
    email: string;
    fullName: string;
    role: string;
    credentials?: string | null;
  }) =>
    request<AdminUserSummary>("/admin/users/invite", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  resendTeamInvite: (id: string) =>
    request<AdminUserSummary>(`/admin/users/${id}/resend-invite`, { method: "POST" }),

  updateTeamUser: (
    id: string,
    payload: { role?: string; isActive?: boolean; fullName?: string; credentials?: string | null }
  ) =>
    request<AdminUserSummary>(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  removeTeamUser: (id: string) =>
    request<{
      removed: boolean;
      unassigned: {
        leads: number;
        jobs: number;
        openTasks: number;
        conversationMemberships: number;
        notifications: number;
        pushSubscriptions: number;
      };
    }>(`/admin/users/${id}`, { method: "DELETE" }),

  listAuditLogs: (params?: { action?: string; entityType?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.action) qs.set("action", params.action);
    if (params?.entityType) qs.set("entityType", params.entityType);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return request<{
      items: AuditLogEntry[];
      total: number;
      page: number;
      limit: number;
    }>(`/admin/audit-logs${q ? `?${q}` : ""}`);
  },

  updateUserPhone: (
    id: string,
    body: { phoneEnabled?: boolean; dialpadUserId?: string | null }
  ) => request<AdminUserSummary>(`/admin/users/${id}/phone`, { method: "PATCH", body: JSON.stringify(body) }),

  listWorkflowExecutions: (params?: { workflowId?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.workflowId) qs.set("workflowId", params.workflowId);
    if (params?.status) qs.set("status", params.status);
    const q = qs.toString();
    return request<{
      items: Array<{
        id: string;
        status: string;
        currentNodeId: string | null;
        triggeredBy: string;
        context: Record<string, unknown>;
        startedAt: string;
        completedAt: string | null;
        error: string | null;
        isTestRun: boolean;
        migratedToExecutionId: string | null;
        workflowVersion: {
          id: string;
          versionNumber: number;
          workflowId: string;
          nodes: unknown;
        };
      }>;
    }>(`/admin/workflow-executions${q ? `?${q}` : ""}`);
  },

  migrateWorkflowExecution: (
    executionId: string,
    payload: { targetVersionId: string; mapping: Record<string, string>; reason?: string }
  ) =>
    request<unknown>(`/admin/workflow-executions/${executionId}/migrate`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  bulkMigrateWorkflowExecutions: (payload: {
    executionIds: string[];
    targetVersionId: string;
    mapping: Record<string, string>;
    reason: string;
  }) =>
    request<{ migrated: number }>("/admin/workflow-executions/bulk-migrate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  lookupCustomerByPhone: (phone: string) =>
    request<{
      customers: Array<{
        id: string;
        firstName: string;
        lastName: string;
        leads?: { id: string }[];
        jobs?: { id: string }[];
      }>;
    }>(`/customers/lookup/phone?phone=${encodeURIComponent(phone)}`),



  getLeadCounts: () =>
    request<{
      active: number;
      all: number;
      stages: Record<string, number>;
      sources: Record<string, number>;
    }>("/leads/counts"),

  listLeads: (params?: Record<string, string>) => {

    const qs = params ? `?${new URLSearchParams(params)}` : "";

    return request<Paginated<Lead> & { stageLabels?: Record<string, string> }>(`/leads${qs}`);

  },

  getLeadBoard: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params)}` : "";
    return request<import("@/crm/types").PipelineBoardResponse>(`/leads/board${qs}`);
  },

  getLead: (id: string) => request<LeadDetail>(`/leads/${id}`),

  getLeadThread: (id: string, params?: { limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return request<LeadThreadPage>(`/leads/${id}/thread${q ? `?${q}` : ""}`);
  },

  checkLeadDuplicates: (params: {
    email: string;
    phone: string;
    propertyAddress?: string;
    propertyPostcode?: string;
  }) =>
    request<{ matches: LeadDuplicateMatch[] }>(
      `/leads/duplicate-check?${new URLSearchParams(
        Object.entries(params).filter(([, value]) => Boolean(value)) as [string, string][]
      )}`
    ),

  createLead: (payload: CreateLeadPayload) =>

    request<CreateLeadResult>("/intake/leads/DIRECT", {

      method: "POST",

      body: JSON.stringify({ ...payload, source: payload.source ?? "DIRECT", sourceRef: payload.sourceRef ?? `manual-${Date.now()}` }),

    }),

  updateLead: (
    id: string,
    payload: {
      quotedAmount?: number;
      surveyLevel?: SurveyLevel;
      assignedToId?: string | null;
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      propertyAddress?: string;
      propertyPostcode?: string;
    }
  ) => request<Lead>(`/leads/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  updateLeadStage: (id: string, stage: string) =>

    request<Lead>(`/leads/${id}/stage`, { method: "POST", body: JSON.stringify({ stage }) }),

  markLeadInConversation: (id: string) =>
    request<Lead>(`/leads/${id}/in-conversation`, { method: "POST" }),

  returnLeadToPipeline: (id: string) =>
    request<Lead>(`/leads/${id}/return-to-pipeline`, { method: "POST" }),

  markLeadLost: (id: string, lostReason: string, lostReasonNote?: string) =>

    request<Lead>(`/leads/${id}/mark-lost`, { method: "POST", body: JSON.stringify({ lostReason, lostReasonNote }) }),

  bringLeadBack: (id: string) =>
    request<Lead>(`/leads/${id}/bring-back`, { method: "POST" }),

  markLeadWon: (
    id: string,
    quotedAmount: number,
    options?: { surveyLevel?: SurveyLevel }
  ) =>
    request<Lead>(`/leads/${id}/mark-won`, {
      method: "POST",
      body: JSON.stringify({
        quotedAmount,
        ...(options?.surveyLevel ? { surveyLevel: options.surveyLevel } : {}),
      }),
    }),

  convertLead: (
    id: string,
    agreedAmount: number,
    options?: { surveyLevel?: SurveyLevel }
  ) =>
    request<{ lead: Lead; job: Job }>(`/leads/${id}/convert-to-job`, {
      method: "POST",
      body: JSON.stringify({
        agreedAmount,
        ...(options?.surveyLevel ? { surveyLevel: options.surveyLevel } : {}),
      }),
    }),
  stopCadence: (id: string, reason?: string) =>

    request<Lead>(`/leads/${id}/stop-cadence`, { method: "POST", body: JSON.stringify({ reason }) }),

  advanceLeadWorkflow: (id: string) =>
    request<{ nextWorkflowStep: NextWorkflowStep | null }>(`/leads/${id}/advance-workflow`, {
      method: "POST",
    }),

  pauseCadence: (id: string) => request<{ paused: boolean }>(`/leads/${id}/pause-cadence`, { method: "POST" }),

  resumeCadence: (id: string) => request<{ resumed: boolean }>(`/leads/${id}/resume-cadence`, { method: "POST" }),

  deleteLead: (id: string) => request<{ deleted: boolean; id: string }>(`/leads/${id}`, { method: "DELETE" }),

  listTags: (search?: string) => {
    const qs = search ? `?${new URLSearchParams({ search })}` : "";
    return request<{ items: LeadTag[] }>(`/tags${qs}`);
  },

  listSurveyTypes: (params?: { includeArchived?: boolean }) => {
    const qs = params?.includeArchived ? "?includeArchived=1" : "";
    return request<{ items: SurveyType[] }>(`/survey-types${qs}`);
  },

  createSurveyType: (payload: { label: string }) =>
    request<SurveyType>("/survey-types", { method: "POST", body: JSON.stringify(payload) }),

  updateSurveyType: (id: string, payload: { label?: string; archived?: boolean }) =>
    request<SurveyType>(`/survey-types/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  addLeadTag: (leadId: string, payload: { tagId?: string; name?: string; color?: string }) =>
    request<Lead>(`/leads/${leadId}/tags`, { method: "POST", body: JSON.stringify(payload) }),

  removeLeadTag: (leadId: string, tagId: string) =>
    request<Lead>(`/leads/${leadId}/tags/${tagId}`, { method: "DELETE" }),

  addCustomerTag: (customerId: string, payload: { tagId?: string; name?: string; color?: string }) =>
    request<{ tags: LeadTag[] }>(`/customers/${customerId}/tags`, { method: "POST", body: JSON.stringify(payload) }),

  removeCustomerTag: (customerId: string, tagId: string) =>
    request<{ tags: LeadTag[] }>(`/customers/${customerId}/tags/${tagId}`, { method: "DELETE" }),



  listCustomers: (params?: Record<string, string>) => {

    const qs = params ? `?${new URLSearchParams(params)}` : "";

    return request<Paginated<Customer>>(`/customers${qs}`);

  },

  getCustomer: (id: string) =>

    request<Customer & { leads: Lead[]; jobs: Job[] }>(`/customers/${id}`),

  listCompanies: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params)}` : "";
    return request<Paginated<import("@/crm/types").CrmCompanyRow>>(`/companies${qs}`);
  },

  getCompany: (id: string) => request<import("@/crm/types").CrmCompanyDetail>(`/companies/${id}`),

  deleteCompanyContacts: (id: string, contactIds: string[]) =>
    request<{ deleted: number; blocked: string[] }>(`/companies/${encodeURIComponent(id)}/contacts`, {
      method: "DELETE",
      body: JSON.stringify({ contactIds }),
    }),



  listJobs: (params?: Record<string, string>) => {

    const qs = params ? `?${new URLSearchParams(params)}` : "";

    return request<Paginated<Job>>(`/jobs${qs}`);

  },

  getJob: (id: string) => request<Job & { payments?: { id: string; amount: number; status: string; paidAt?: string | null }[] }>(`/jobs/${id}`),

  createPaymentLink: (id: string) => request<{ url: string; id: string }>(`/jobs/${id}/payment-link`, { method: "POST" }),

  markJobPaid: (id: string, amount?: number) =>

    request<Job>(`/jobs/${id}/mark-paid`, { method: "POST", body: JSON.stringify({ amount }) }),

  updateJob: (id: string, payload: Record<string, unknown>) =>
    request<Job>(`/jobs/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  /** Cancel a job; voidPayment also takes its money out of income. Never refunds in Stripe. */
  cancelJob: (id: string, payload: { voidPayment: boolean; reason?: string }) =>
    request<Job>(`/jobs/${id}/cancel`, { method: "POST", body: JSON.stringify(payload) }),

  updateJobStage: (id: string, stage: string, opts?: { skipTrigger?: boolean }) =>
    request<Job>(`/jobs/${id}/stage`, {
      method: "POST",
      body: JSON.stringify({
        stage,
        ...(opts?.skipTrigger ? { skipStageTrigger: true } : {}),
      }),
    }),

  confirmJobAccessDetails: (id: string) =>
    request<Job>(`/jobs/${id}/confirm-access-details`, { method: "POST" }),

  notifyJobSurveyor: (id: string, payload?: { accessNotes?: string | null }) =>
    request<Job>(`/jobs/${id}/notify-surveyor`, { method: "POST", body: JSON.stringify(payload ?? {}) }),

  issueJobReport: (id: string) =>
    request<Job>(`/jobs/${id}/issue-report`, { method: "POST" }),

  sendJobReviewRequest: (id: string) =>
    request<Job>(`/jobs/${id}/send-review-request`, { method: "POST" }),

  listSurveyors: () =>
    request<{ items: { id: string; fullName: string; email: string }[] }>("/jobs/assignees/surveyors"),

  getTradeSchedule: () => request<{ items: Job[] }>("/jobs/schedule"),

  addJobDocument: (id: string, doc: { type: string; filename: string; storageUrl: string; mimeType?: string; sizeBytes?: number }) =>
    request<JobDocument>(`/jobs/${id}/documents`, { method: "POST", body: JSON.stringify(doc) }),

  uploadJobDocument: async (id: string, file: File, type: string) => {
    if (file.size > MAX_JOB_DOCUMENT_BYTES) {
      throw new Error("File is too large. Maximum size is 50 MB.");
    }
    const intent = await request<{
      documentId: string;
      signedUrl: string;
      filename: string;
      mimeType: string;
      type: string;
    }>(`/jobs/${id}/documents/upload-url`, {
      method: "POST",
      body: JSON.stringify({
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        type,
      }),
    });
    const uploadFile =
      file.type === intent.mimeType ? file : new File([file], file.name, { type: intent.mimeType });
    await uploadFileToSignedUrl(intent.signedUrl, uploadFile);
    return request<JobDocument>(`/jobs/${id}/documents/upload-complete`, {
      method: "POST",
      body: JSON.stringify({
        documentId: intent.documentId,
        filename: intent.filename,
        mimeType: intent.mimeType,
        sizeBytes: file.size,
        type: intent.type,
      }),
    });
  },

  deleteJobDocument: (jobId: string, documentId: string) =>
    request<{ deleted: true }>(`/jobs/${jobId}/documents/${documentId}`, { method: "DELETE" }),

  listJobDocuments: (id: string) =>
    request<{ items: JobDocument[] }>(`/jobs/${id}/documents`),

  updateSnagging: (id: string, items: SnaggingItem[]) =>
    request<Job>(`/jobs/${id}/snagging`, { method: "PATCH", body: JSON.stringify({ items }) }),

  signOffJob: (id: string) => request<Job>(`/jobs/${id}/sign-off`, { method: "POST" }),



  listTemplates: () => request<{ items: MessageTemplate[] }>("/templates"),

  getTemplate: (id: string) => request<MessageTemplate>(`/templates/${id}`),

  previewTemplate: (id: string, ctx?: { leadId?: string; jobId?: string }) =>

    request<{ subject: string | null; body: string }>(`/templates/${id}/preview`, { method: "POST", body: JSON.stringify(ctx ?? {}) }),

  updateTemplate: (id: string, payload: Partial<MessageTemplate>) =>
    request<MessageTemplate>(`/templates/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  createTemplate: (payload: {
    name: string;
    channel: "EMAIL" | "SMS" | "WHATSAPP";
    trigger: string;
    subject?: string;
    body: string;
  }) => request<MessageTemplate>("/templates", { method: "POST", body: JSON.stringify(payload) }),

  deleteTemplate: (id: string) =>
    request<{ deleted: true }>(`/templates/${id}`, { method: "DELETE" }),



  listMessages: (params?: Record<string, string>) => {

    const qs = params ? `?${new URLSearchParams(params)}` : "";

    return request<Paginated<Message>>(`/messages${qs}`);

  },

  getInbox: (params?: {
    cursor?: string | null;
    limit?: number;
    query?: string;
    leadId?: string;
  }, init?: RequestInit) => {
    const qs = new URLSearchParams();
    if (params?.cursor) qs.set("cursor", params.cursor);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.query) qs.set("query", params.query);
    if (params?.leadId) qs.set("leadId", params.leadId);
    const q = qs.toString();
    return request<{
      items: InboxThread[];
      limit: number;
      hasMore: boolean;
      nextCursor: string | null;
    }>(`/messages/inbox${q ? `?${q}` : ""}`, init);
  },

  getInboxUnreadCount: () =>
    request<{ threadCount: number; messageCount: number }>("/messages/inbox/unread-count"),

  markInboxThreadRead: (leadId: string) =>
    request<{ leadId: string; readAt: string }>(`/messages/inbox/${leadId}/read`, {
      method: "POST",
    }),

  markInboxThreadUnread: (leadId: string) =>
    request<{ leadId: string; unread: true }>(`/messages/inbox/${leadId}/unread`, {
      method: "POST",
    }),

  pinInboxThread: (leadId: string, pinned: boolean) =>
    request<{ leadId: string; pinned: boolean }>(`/messages/inbox/${leadId}/pin`, {
      method: "POST",
      body: JSON.stringify({ pinned }),
    }),

  sendMessage: (payload: {

    channel: "EMAIL" | "SMS" | "WHATSAPP";

    leadId?: string;

    jobId?: string;

    templateId?: string;

    toAddress?: string;

    ccAddresses?: string[];

    subject?: string;

    body?: string;

    htmlBody?: string;

    mediaUrls?: string[];

    replyToMessageId?: string;

  }) => request<Message>("/messages/send", { method: "POST", body: JSON.stringify(payload) }),

  getSmsConfig: () => request<SmsConfig>("/sms/config"),

  /** A 5-minute link to open a stored job or lead document (the bucket is private). */
  documentLink: (url: string) =>
    request<{ url: string }>("/documents/link", { method: "POST", body: JSON.stringify({ url }) }),

  uploadMessageMedia: async (file: File) => {
    const { fileToDataUrl } = await import("@/crm/lib/messageMediaAttachments");
    const image = await fileToDataUrl(file);
    return request<{ url: string; filename: string; mimeType: string }>("/messages/media/upload", {
      method: "POST",
      body: JSON.stringify({ image, filename: file.name }),
    });
  },



  listWorkflows: (showDeleted = false) =>

    request<{ items: WorkflowSummary[] }>(`/workflows${showDeleted ? "?showDeleted=true" : ""}`),

  createWorkflow: (body: { name: string; description?: string; trigger: string }) =>

    request<WorkflowSummary>("/workflows", { method: "POST", body: JSON.stringify(body) }),

  getWorkflow: (id: string) => request<WorkflowDetail>(`/workflows/${id}`),

  saveWorkflowDraft: (id: string, draft: { nodes: unknown; edges: unknown }) =>

    request<{ workflow: WorkflowDetail; warnings: unknown[] }>(`/workflows/${id}/draft`, { method: "PUT", body: JSON.stringify(draft) }),

  publishWorkflow: (id: string, changeNote?: string) =>

    request<unknown>(`/workflows/${id}/publish`, { method: "POST", body: JSON.stringify({ changeNote }) }),

  unpublishWorkflow: (id: string) =>
    request<WorkflowDetail>(`/workflows/${id}/unpublish`, { method: "POST", body: JSON.stringify({}) }),

  activateWorkflow: (id: string) =>
    request<WorkflowDetail>(`/workflows/${id}/activate`, { method: "POST", body: JSON.stringify({}) }),

  listWorkflowVersions: (id: string) => request<{ items: WorkflowVersion[] }>(`/workflows/${id}/versions`),

  restoreWorkflowVersion: (id: string, versionId: string) =>

    request<WorkflowDetail>(`/workflows/${id}/versions/${versionId}/restore`, { method: "POST" }),

  activateWorkflowVersion: (id: string, versionId: string) =>

    request<WorkflowDetail>(`/workflows/${id}/versions/${versionId}/activate`, { method: "POST" }),

  testRunWorkflow: (
    id: string,
    ctx: { leadId?: string; jobId?: string; sendLiveMessages?: boolean }
  ) =>
    request<unknown>(`/workflows/${id}/test-run`, { method: "POST", body: JSON.stringify(ctx) }),

  deleteWorkflow: (id: string) => request<WorkflowSummary>(`/workflows/${id}`, { method: "DELETE" }),

  restoreWorkflow: (id: string) =>
    request<WorkflowSummary>(`/workflows/${id}/restore`, { method: "POST" }),

  purgeWorkflow: (id: string) =>
    request<{ purged: true }>(`/workflows/${id}/purge`, { method: "POST" }),

  listConversations: (params?: { leadId?: string; jobId?: string; customerId?: string; kind?: string }) => {
    const qs = params ? `?${new URLSearchParams(params)}` : "";
    return request<{ items: InternalConversationSummary[] }>(`/conversations${qs}`);
  },

  getTeamChatUnreadCount: () => request<{ unreadCount: number }>("/conversations/unread-count"),

  createConversation: (payload: {
    kind: "DIRECT" | "GROUP" | "BROADCAST" | "RECORD_THREAD";
    participantIds?: string[];
    title?: string;
    leadId?: string;
    jobId?: string;
    customerId?: string;
  }) =>
    request<InternalConversationSummary>("/conversations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getConversation: (id: string) => request<InternalConversationSummary>(`/conversations/${id}`),

  listConversationMessages: (
    id: string,
    pageOrOptions: number | { page?: number; latest?: boolean } = 1
  ) => {
    const params = new URLSearchParams({ limit: "100" });
    if (typeof pageOrOptions === "number") {
      params.set("page", String(pageOrOptions));
    } else {
      if (pageOrOptions.latest) params.set("latest", "true");
      else params.set("page", String(pageOrOptions.page ?? 1));
    }
    return request<
      Paginated<InternalMessageItem> & { lastPage?: number; hasOlder?: boolean }
    >(`/conversations/${id}/messages?${params}`);
  },

  getConversationMessage: (conversationId: string, messageId: string) =>
    request<InternalMessageItem>(`/conversations/${conversationId}/messages/${messageId}`),

  initConversationAttachment: (
    conversationId: string,
    payload: { filename: string; mimeType: string; sizeBytes: number }
  ) =>
    request<{ id: string; signedUrl: string; token: string; storagePath: string }>(
      `/conversations/${conversationId}/attachments/init`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  uploadConversationAttachment: async (conversationId: string, file: File) => {
    const init = await api.initConversationAttachment(conversationId, {
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });

    const uploadRes = await fetch(init.signedUrl, {
      method: "PUT",
      headers: {
        "Content-Type": file.type,
        "x-upsert": "true",
      },
      body: file,
    });

    if (!uploadRes.ok) {
      throw new Error("ATTACHMENT_UPLOAD_FAILED");
    }

    return init.id;
  },

  sendConversationMessage: (
    id: string,
    payload: {
      body?: string;
      attachmentIds?: string[];
      parentMessageId?: string;
      referencedMessageId?: string;
      isUrgent?: boolean;
    }
  ) =>
    request<InternalMessageItem>(`/conversations/${id}/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  editConversationMessage: (conversationId: string, messageId: string, body: string) =>
    request<InternalMessageItem>(`/conversations/${conversationId}/messages/${messageId}`, {
      method: "PATCH",
      body: JSON.stringify({ body }),
    }),

  deleteConversationMessage: (conversationId: string, messageId: string) =>
    request<{ deleted: boolean }>(`/conversations/${conversationId}/messages/${messageId}`, {
      method: "DELETE",
    }),

  pinConversationMessage: (conversationId: string, messageId: string) =>
    request<{ pinned: boolean }>(
      `/conversations/${conversationId}/messages/${messageId}/pin`,
      { method: "POST" }
    ),

  unpinConversationMessage: (conversationId: string, messageId: string) =>
    request<{ pinned: boolean }>(
      `/conversations/${conversationId}/messages/${messageId}/pin`,
      { method: "DELETE" }
    ),

  getPinnedMessages: (conversationId: string) =>
    request<{ items: InternalMessageItem[] }>(`/conversations/${conversationId}/pinned`),

  getMessageReadReceipts: (conversationId: string, messageId: string) =>
    request<{ receipts: ReadReceiptDetail[] }>(
      `/conversations/${conversationId}/read-receipts/${messageId}`
    ),

  createTaskFromMessage: (
    conversationId: string,
    messageId: string,
    payload?: { title?: string; assigneeId?: string }
  ) =>
    request<{ activityId: string; title: string }>(
      `/conversations/${conversationId}/messages/${messageId}/create-task`,
      { method: "POST", body: JSON.stringify(payload ?? {}) }
    ),

  searchConversations: (q: string) =>
    request<ChatSearchResults>(`/conversations/search?q=${encodeURIComponent(q)}`),

  getOnlineUsers: () => request<{ userIds: string[] }>("/conversations/online"),

  updateConversation: (id: string, payload: { title?: string }) =>
    request<InternalConversationSummary>(`/conversations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  addConversationParticipants: (id: string, userIds: string[]) =>
    request<{ added: number }>(`/conversations/${id}/participants`, {
      method: "POST",
      body: JSON.stringify({ userIds }),
    }),

  removeConversationParticipant: (id: string, userId: string) =>
    request<{ removed: boolean }>(`/conversations/${id}/participants/${userId}`, {
      method: "DELETE",
    }),

  setConversationMuted: (id: string, muted: boolean) =>
    request<{ muted: boolean }>(`/conversations/${id}/mute`, {
      method: "POST",
      body: JSON.stringify({ muted }),
    }),

  setConversationArchived: (id: string, archived: boolean) =>
    request<{ archived: boolean }>(`/conversations/${id}/archive`, {
      method: "POST",
      body: JSON.stringify({ archived }),
    }),

  sendTypingIndicator: (id: string, isTyping: boolean) =>
    request<{ ok: boolean }>(`/conversations/${id}/typing`, {
      method: "POST",
      body: JSON.stringify({ isTyping }),
    }),

  getCollaborationEventsUrl: () => `${API_BASE}/conversations/events`,

  markConversationRead: (id: string) =>
    request<{ readAt: string }>(`/conversations/${id}/read`, { method: "POST" }),

  toggleMessageReaction: (conversationId: string, messageId: string, emoji: string) =>
    request<{ reactions: MessageReaction[] }>(
      `/conversations/${conversationId}/messages/${messageId}/reactions`,
      { method: "POST", body: JSON.stringify({ emoji }) }
    ),

  getMentionSuggestions: (q?: string) => {
    const qs = q ? `?q=${encodeURIComponent(q)}` : "";
    return request<MentionSuggestion>(`/conversations/mention-suggestions${qs}`);
  },

  listNotifications: (unreadOnly = false, limit?: number) => {
    const qs = new URLSearchParams();
    if (unreadOnly) qs.set("unreadOnly", "true");
    if (limit) qs.set("limit", String(limit));
    const q = qs.toString();
    return request<{ items: UserNotificationItem[]; unreadCount: number }>(
      `/notifications${q ? `?${q}` : ""}`
    );
  },

  getUnreadNotificationCount: () => request<{ unreadCount: number }>("/notifications/unread-count"),

  markNotificationRead: (id: string) =>
    request<{ id: string; isRead: boolean }>(`/notifications/${id}/read`, { method: "POST" }),

  markAllNotificationsRead: () =>
    request<{ updated: number }>("/notifications/read-all", { method: "POST" }),

  getVapidPublicKey: () => request<{ publicKey: string | null }>("/notifications/vapid-public-key"),

  registerPushSubscription: (payload: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    userAgent?: string;
  }) =>
    request<{ id: string }>("/notifications/push-subscriptions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  removePushSubscription: (endpoint: string) =>
    request<{ removed: boolean }>("/notifications/push-subscriptions", {
      method: "DELETE",
      body: JSON.stringify({ endpoint }),
    }),

  listTasks: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params)}` : "";
    return request<Paginated<Task>>(`/tasks${qs}`);
  },

  getMyTasks: () => request<DashboardMyTasks>("/tasks/mine"),

  getTask: (id: string) => request<Task>(`/tasks/${id}`),

  createTask: (payload: CreateTaskPayload) =>
    request<Task>("/tasks", { method: "POST", body: JSON.stringify(payload) }),

  updateTask: (id: string, payload: UpdateTaskPayload) =>
    request<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  completeTask: (id: string) =>
    request<Task>(`/tasks/${id}/complete`, { method: "POST" }),

  deleteTask: (id: string) =>
    request<{ deleted: boolean }>(`/tasks/${id}`, { method: "DELETE" }),

  listPartners: () =>
    request<{
      items: Array<{
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        description: string | null;
        contactEmail: string | null;
        createdAt: string;
        lastUsedAt: string | null;
        leadCount: number;
      }>;
    }>("/partners"),

  createPartner: (payload: { name: string; description?: string; contactEmail?: string }) =>
    request<{
      id: string;
      name: string;
      slug: string;
      apiKey: string;
      isActive: boolean;
      description: string | null;
      contactEmail: string | null;
      createdAt: string;
    }>("/partners", { method: "POST", body: JSON.stringify(payload) }),

  getPartner: (id: string) =>
    request<{
      id: string;
      name: string;
      slug: string;
      apiKey: string;
      isActive: boolean;
      description: string | null;
      contactEmail: string | null;
      createdAt: string;
      lastUsedAt: string | null;
      leadCount: number;
    }>(`/partners/${id}`),

  updatePartner: (
    id: string,
    payload: { name?: string; description?: string; contactEmail?: string; isActive?: boolean }
  ) =>
    request<{
      id: string;
      name: string;
      slug: string;
      isActive: boolean;
      description: string | null;
      contactEmail: string | null;
      createdAt: string;
      lastUsedAt: string | null;
      leadCount: number;
    }>(`/partners/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  regeneratePartnerKey: (id: string) =>
    request<{ id: string; name: string; apiKey: string }>(`/partners/${id}/regenerate-key`, {
      method: "POST",
    }),

  deletePartner: (id: string) =>
    request<{ deleted: boolean }>(`/partners/${id}`, { method: "DELETE" }),

  getThirdPartyDocs: () =>
    request<{
      endpoint: string;
      authentication: { type: string; header: string; description: string };
      contentType: string;
      requiredFields: Record<string, string>;
      optionalFields: Record<string, string>;
      responses: Record<string, { description: string; body: unknown }>;
      example: { request: { headers: Record<string, string>; body: unknown } };
    }>("/intake/docs/third-party"),

  getProspectingStatus: () =>
    request<import("@/crm/types/prospecting").ProspectingStatus>("/prospecting/status"),

  listProspectingRuns: (params?: { page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.size ? `?${qs}` : "";
    return request<{
      items: import("@/crm/types/prospecting").ProspectingRunSummary[];
      total: number;
    }>(`/prospecting/runs${suffix}`);
  },

  getProspectingRun: (id: string) =>
    request<import("@/crm/types/prospecting").ProspectingRunSummary>(`/prospecting/runs/${encodeURIComponent(id)}`),

  startProspectingRun: (
    kind: import("@/crm/types/prospecting").ProspectingRunKind = "manual",
    extra?: { query?: string; lane?: string; serviceId?: string; area?: string },
  ) =>
    request<import("@/crm/types/prospecting").ProspectingRunSummary>("/prospecting/runs", {
      method: "POST",
      body: JSON.stringify({ kind, ...extra }),
    }),

  listProspectingOpportunities: (params?: { page?: number; limit?: number; search?: string; status?: string; workflow?: string; lane?: string; decision?: string; hasContact?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.search) qs.set("search", params.search);
    if (params?.status) qs.set("status", params.status);
    if (params?.workflow) qs.set("workflow", params.workflow);
    if (params?.lane) qs.set("lane", params.lane);
    if (params?.decision) qs.set("decision", params.decision);
    if (params?.hasContact) qs.set("hasContact", "1");
    const suffix = qs.size ? `?${qs}` : "";
    return request<import("@/crm/types/prospecting").ProspectingListResponse<import("@/crm/types/prospecting").ProspectOpportunityRow>>(
      `/prospecting/opportunities${suffix}`,
    );
  },

  getProspectingCard: (id: string) =>
    request<import("@/crm/types/prospecting").ProspectCard>(`/prospecting/opportunities/${id}`),

  reviewProspectingOpportunity: (
    id: string,
    body: { action: "approve" | "reject"; reason?: string; ownerUserId?: string },
  ) =>
    request<{ id: string; status: string; decision: string | null; leadId?: string | null }>(`/prospecting/opportunities/${id}/review`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getTenderFilter: () =>
    request<import("@/crm/types/prospecting").TenderFilter>("/prospecting/tender-filter"),

  saveTenderFilter: (body: import("@/crm/types/prospecting").TenderFilter) =>
    request<import("@/crm/types/prospecting").TenderFilter & { filteredOut: number }>("/prospecting/tender-filter", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  listProspectingAccounts: (params?: { page?: number; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.size ? `?${qs}` : "";
    return request<import("@/crm/types/prospecting").ProspectingListResponse<import("@/crm/types/prospecting").ProspectAccountRow>>(
      `/prospecting/accounts${suffix}`,
    );
  },

  listProspectingProcurements: (params?: { page?: number; frameworks?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.frameworks) qs.set("frameworks", "1");
    const suffix = qs.size ? `?${qs}` : "";
    return request<import("@/crm/types/prospecting").ProspectingListResponse<import("@/crm/types/prospecting").ProspectProcurementRow>>(
      `/prospecting/procurements${suffix}`,
    );
  },

  exportProspecting: (type: "accounts" | "opportunities" | "evidence" | "frameworks" | "contacts") =>
    request<{ type: string; rows: Record<string, unknown>[] }>(`/prospecting/export/${type}`),

  listContactLists: (params?: { page?: number; search?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.search) qs.set("search", params.search);
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.size ? `?${qs}` : "";
    return request<import("@/crm/types/prospecting").ProspectingListResponse<import("@/crm/types/prospecting").ContactListRow>>(
      `/prospecting/lists${suffix}`,
    );
  },

  createContactList: (name: string, customerType: import("@/crm/types").CustomerType) =>
    request<import("@/crm/types/prospecting").ContactListRow>("/prospecting/lists", {
      method: "POST",
      body: JSON.stringify({ name, customerType }),
    }),

  getContactList: (id: string, params?: { page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.size ? `?${qs}` : "";
    return request<import("@/crm/types/prospecting").ContactListDetail>(
      `/prospecting/lists/${encodeURIComponent(id)}${suffix}`,
    );
  },

  updateContactList: (
    id: string,
    body: { name: string; customerType?: import("@/crm/types").CustomerType }
  ) =>
    request<import("@/crm/types/prospecting").ContactListRow>(`/prospecting/lists/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteContactList: (id: string) =>
    request<{ id: string }>(`/prospecting/lists/${encodeURIComponent(id)}`, { method: "DELETE" }),

  cloneContactList: (id: string) =>
    request<import("@/crm/types/prospecting").ContactListRow>(`/prospecting/lists/${encodeURIComponent(id)}/clone`, {
      method: "POST",
    }),

  addContactListMemberships: (body: {
    listId?: string;
    name?: string;
    customerType?: import("@/crm/types").CustomerType;
    opportunityIds: string[];
  }) =>
    request<import("@/crm/types/prospecting").ContactListAddResult>("/prospecting/lists/memberships", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addContactListMembers: (listId: string, customerIds: string[]) =>
    request<{ added: number; alreadyMembers: number; missing: number }>(
      `/prospecting/lists/${encodeURIComponent(listId)}/members`,
      { method: "POST", body: JSON.stringify({ customerIds }) },
    ),

  removeContactListMembers: (listId: string, memberIds: string[]) =>
    request<{ removed: number }>(`/prospecting/lists/${encodeURIComponent(listId)}/members`, {
      method: "DELETE",
      body: JSON.stringify({ memberIds }),
    }),

  exportContactList: (id: string) =>
    request<{ filename: string; csv: string }>(`/prospecting/lists/${encodeURIComponent(id)}/export`),

  importContactList: (
    id: string,
    body: {
      sourceLabel: string;
      expectEmail: true;
      rows: {
        line: number;
        firstName: string;
        lastName: string;
        email: string;
        phone: string;
        company: string;
      }[];
    },
  ) =>
    request<import("@/crm/types/prospecting").ContactListImportRecord>(
      `/prospecting/lists/${encodeURIComponent(id)}/import`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listContactListImports: (id: string) =>
    request<{ items: import("@/crm/types/prospecting").ContactListImportRecord[] }>(
      `/prospecting/lists/${encodeURIComponent(id)}/imports`,
    ),

  undoContactListImport: (id: string, importId: string) =>
    request<{ removed: number; alreadyUndone: boolean }>(
      `/prospecting/lists/${encodeURIComponent(id)}/imports/${encodeURIComponent(importId)}/undo`,
      { method: "POST" },
    ),

  listCampaigns: (
    page = 1,
    query?: {
      search?: string;
      sort?: string;
      direction?: "asc" | "desc";
      status?: "draft" | "scheduled" | "sent";
      period?: DashboardPeriod;
    },
  ) => {
    const params = new URLSearchParams({ page: String(page) });
    if (query?.search) params.set("search", query.search);
    if (query?.sort) params.set("sort", query.sort);
    if (query?.direction) params.set("direction", query.direction);
    if (query?.status) params.set("tab", query.status);
    if (query?.period) params.set("period", query.period);
    return request<import("@/crm/types").Paginated<import("@/crm/types/campaigns").CampaignListRow>>(
      `/campaigns?${params.toString()}`,
    );
  },

  campaignMetrics: (period?: DashboardPeriod) => {
    const params = new URLSearchParams();
    if (period) params.set("period", period);
    const qs = params.toString();
    return request<{ sent: number; delivered: number; openRate: number; clickRate: number }>(
      `/campaigns/metrics${qs ? `?${qs}` : ""}`,
    );
  },

  createCampaign: (name: string) =>
    request<import("@/crm/types/campaigns").CampaignListRow>("/campaigns", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  getCampaign: (id: string) =>
    request<import("@/crm/types/campaigns").CampaignDetail>(`/campaigns/${id}`),

  updateCampaign: (id: string, body: Partial<import("@/crm/types/campaigns").CampaignDetail>) =>
    request<import("@/crm/types/campaigns").CampaignDetail>(`/campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  sendCampaign: (id: string) =>
    request<import("@/crm/types/campaigns").CampaignDetail>(`/campaigns/${id}/send`, { method: "POST" }),

  previewCampaignAudience: (id: string, audience: import("@/crm/types/campaigns").CampaignAudience) =>
    request<{ willSend: number; alreadyMailed: number }>(`/campaigns/${id}/audience-preview`, {
      method: "POST",
      body: JSON.stringify({ audience }),
    }),

  previewCampaignSendTimes: (
    id: string,
    body: {
      audience: import("@/crm/types/campaigns").CampaignAudience;
      sendDate: string;
      fallbackTime: string;
      quietStart?: string | null;
      quietEnd?: string | null;
    },
  ) =>
    request<{
      hours: { hour: number; predicted: number; fallback: number }[];
      predictedCount: number;
      fallbackCount: number;
      skippedCount: number;
    }>(`/campaigns/${id}/send-times`, { method: "POST", body: JSON.stringify(body) }),

  deleteCampaign: (id: string) =>
    request<{ deleted: true; id: string }>(`/campaigns/${id}`, { method: "DELETE" }),

  duplicateCampaign: (id: string) =>
    request<import("@/crm/types/campaigns").CampaignListRow>(`/campaigns/${id}/duplicate`, { method: "POST" }),

  cancelCampaign: (id: string) =>
    request<import("@/crm/types/campaigns").CampaignListRow>(`/campaigns/${id}/cancel`, { method: "POST" }),

  listCampaignRecipients: (
    id: string,
    query?: { event?: import("@/crm/types/campaigns").CampaignRecipientEvent; search?: string; page?: number },
  ) => {
    const params = new URLSearchParams();
    if (query?.event) params.set("event", query.event);
    if (query?.search) params.set("search", query.search);
    if (query?.page) params.set("page", String(query.page));
    const qs = params.toString();
    return request<import("@/crm/types/campaigns").CampaignRecipientPage>(
      `/campaigns/${id}/recipients${qs ? `?${qs}` : ""}`,
    );
  },

  getCampaignRecipient: (recipientId: string) =>
    request<import("@/crm/types/campaigns").CampaignRecipientDetail>(`/campaigns/recipients/${recipientId}`),

  markCampaignRecipientWon: (
    recipientId: string,
    body: { amount: number; surveyLevel?: string; propertyAddress?: string; propertyPostcode?: string },
  ) =>
    request<{ leadId: string }>(`/campaigns/recipients/${recipientId}/mark-won`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  moveCampaignRecipientToPaid: (
    recipientId: string,
    body: { amount: number; surveyLevel?: string; propertyAddress?: string; propertyPostcode?: string },
  ) =>
    request<{ leadId: string; jobId: string }>(`/campaigns/recipients/${recipientId}/move-to-paid`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  sendCampaignRecipientFollowUp: (
    recipientId: string,
    body: { subject: string; body: string; htmlBody?: string; mediaUrls?: string[]; replyToMessageId?: string },
  ) =>
    request<import("@/crm/types/campaigns").CampaignRecipientMessage>(
      `/campaigns/recipients/${recipientId}/messages`,
      { method: "POST", body: JSON.stringify(body) },
    ),

};

