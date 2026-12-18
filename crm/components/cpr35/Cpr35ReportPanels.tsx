"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FileText, MessagesSquare } from "lucide-react";
import { api } from "@/crm/lib/api";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import type { Job, JobDocument, UserRole } from "@/crm/types";
import { Cpr35Frame } from "@/crm/components/cpr35/Cpr35Frame";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import TextAreaField from "@/crm/components/ui/TextAreaField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import ConfirmModal from "@/crm/components/ui/ConfirmModal";
import { POST_REPORT_TYPES, formatDate, isOpsRole, isQcDecider, labelFrom } from "@/crm/lib/cpr35";
import { cn } from "@/lib/utils";

type Props = {
  job: Job;
  role: UserRole | null;
  currentUserId: string | null;
  onChanged: () => Promise<unknown> | void;
  /** Inside a Matter file row, which has its own heading. */
  bare?: boolean;
};

const err = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/**
 * Report versions, QC approve / return and issue through the CRM (spec §6.8–6.10). Report
 * Submitted is set by the server only after the email is accepted.
 */
export function Cpr35ReportPanel({ job, role, currentUserId, onChanged, bare }: Props) {
  const reports = ((job.documents ?? []) as JobDocument[])
    .filter((d) => d.type === "REPORT")
    .sort((a, b) => (b.version ?? 0) - (a.version ?? 0) || b.createdAt.localeCompare(a.createdAt));
  const reviews = job.qcReviews ?? [];
  const latest = reports[0];
  const lastReview = reviews[0];
  const approved = Boolean(lastReview && lastReview.decision === "APPROVED" && latest && lastReview.documentId === latest.id);
  const ownReport = Boolean(currentUserId && job.assignedTo?.id === currentUserId);
  const canQc = isQcDecider(role) && !ownReport && job.stage === "REPORT_QC";
  const ops = isOpsRole(role);

  const [decision, setDecision] = useState<"APPROVED" | "RETURNED">("APPROVED");
  const [comments, setComments] = useState("");
  const [deadline, setDeadline] = useState("");
  const [busy, setBusy] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);

  async function submitQc() {
    setBusy(true);
    try {
      await cpr35Api.decideQc(job.id, {
        decision,
        comments: comments.trim() || undefined,
        amendmentDeadline: decision === "RETURNED" && deadline ? new Date(`${deadline}T17:00:00`).toISOString() : undefined,
        documentId: latest?.id,
      });
      toast.success(decision === "APPROVED" ? "Report approved" : "Report returned to the surveyor");
      setComments("");
      setDeadline("");
      await onChanged();
    } catch (e) {
      toast.error(err(e, "Could not record the QC decision"));
    } finally {
      setBusy(false);
    }
  }

  async function issue() {
    setBusy(true);
    setIssueError(null);
    try {
      await api.issueJobReport(job.id);
      setIssueOpen(false);
      toast.success("Report issued to the client");
      await onChanged();
    } catch (e) {
      setIssueError(err(e, "The report was not sent"));
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function reviewRequest() {
    setBusy(true);
    try {
      await api.sendJobReviewRequest(job.id);
      toast.success("Review request sent");
      await onChanged();
    } catch (e) {
      toast.error(err(e, "Could not send the review request"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Cpr35Frame title="Report and quality assurance" icon={FileText} bare={bare}>
      <div className="space-y-5">
        <section className="space-y-2">
          <h3 className="text-sm font-medium text-ink">Report versions</h3>
          {reports.length === 0 ? (
            <p className="text-sm text-ink-muted">Upload the draft as a Report document. Each upload becomes a new version; earlier versions are kept.</p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {reports.map((d) => {
                const review = reviews.find((r) => r.documentId === d.id);
                const issued = job.reportDeliveredAt && job.reportFinalUrl === d.storageUrl;
                return (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                    <FileText className="size-4 text-brand" aria-hidden />
                    <a href={d.storageUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-ink hover:text-brand">
                      v{d.version ?? 1} · {d.filename}
                    </a>
                    <span className="text-xs text-ink-muted">{formatDate(d.createdAt, true)}</span>
                    {issued ? (
                      <span className="text-xs font-medium text-emerald-700">Issued</span>
                    ) : review ? (
                      <span className={cn("text-xs font-medium", review.decision === "APPROVED" ? "text-emerald-700" : "text-amber-700")}>
                        {review.decision === "APPROVED" ? "QC approved" : "Returned"}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {reviews.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-medium text-ink">QC decisions</h3>
            <ul className="space-y-2">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-lg border border-line px-3 py-2 text-sm">
                  <p className={r.decision === "APPROVED" ? "font-medium text-emerald-700" : "font-medium text-amber-700"}>
                    {r.decision === "APPROVED" ? "Approved" : "Returned for amendment"} · v{r.reportVersion ?? 1}
                    <span className="font-normal text-ink-muted">
                      {" "}
                      by {r.reviewer?.fullName ?? "QC"} on {formatDate(r.createdAt, true)}
                    </span>
                  </p>
                  {r.comments && <p className="mt-1 whitespace-pre-wrap text-ink">{r.comments}</p>}
                  {r.amendmentDeadline && <p className="mt-1 text-xs text-ink-muted">Amend by {formatDate(r.amendmentDeadline)}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {canQc && latest && !approved && (
          <section className="space-y-3 rounded-xl border border-line bg-sidebar/40 p-4">
            <h3 className="text-sm font-medium text-ink">QC decision on v{latest.version ?? 1}</h3>
            <SelectField label="Decision" value={decision} onChange={(e) => setDecision(e.target.value as "APPROVED" | "RETURNED")} className="max-w-xs">
              <option value="APPROVED">Approve</option>
              <option value="RETURNED">Return for amendment</option>
            </SelectField>
            <TextAreaField
              label={decision === "RETURNED" ? "Comments for the surveyor (required)" : "Comments (optional)"}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="min-h-20"
            />
            {decision === "RETURNED" && (
              <TextField label="Amendment deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="max-w-xs" />
            )}
            <PrimaryButton
              type="button"
              className="w-auto px-6"
              disabled={busy || (decision === "RETURNED" && !comments.trim())}
              onClick={() => void submitQc()}
            >
              {busy ? "Saving…" : decision === "APPROVED" ? "Approve report" : "Return to surveyor"}
            </PrimaryButton>
          </section>
        )}
        {job.stage === "REPORT_QC" && isQcDecider(role) && ownReport && (
          <p className="text-xs text-ink-muted">You wrote this report, so another reviewer must QC it.</p>
        )}
        {job.stage === "REPORT_QC" && !isQcDecider(role) && !approved && (
          <p className="text-xs text-ink-muted">Waiting for QC. Only QC reviewers or Admin can approve a CPR35 report.</p>
        )}

        {ops && job.stage === "REPORT_QC" && approved && !job.reportDeliveredAt && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
            <p className="text-sm text-emerald-900">QC approved v{latest?.version ?? 1}. Issue it to the client through the CRM.</p>
            <PrimaryButton type="button" className="w-auto px-6" onClick={() => setIssueOpen(true)}>
              Issue report
            </PrimaryButton>
          </div>
        )}

        {job.reportDeliveredAt && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm">
            <p className="text-ink">Report Submitted {formatDate(job.reportDeliveredAt, true)}.</p>
            {job.clientType !== "B2B" &&
              ops &&
              (job.reviewRequestSentAt ? (
                <span className="text-ink-muted">Review request sent {formatDate(job.reviewRequestSentAt, true)}</span>
              ) : (
                <SecondaryButton type="button" size="small" className="w-auto" disabled={busy} onClick={() => void reviewRequest()}>
                  Send review request (email + SMS)
                </SecondaryButton>
              ))}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={issueOpen}
        title="Issue the approved report?"
        description={`This emails v${latest?.version ?? 1} to the ${job.clientType === "B2B" ? "instructing contact" : "client"} with the report attached. Report Submitted is set only if the email is accepted.`}
        confirmLabel="Issue report"
        loading={busy}
        error={issueError ?? undefined}
        onCancel={() => setIssueOpen(false)}
        onConfirm={() => void issue()}
      />
    </Cpr35Frame>
  );
}

/** Queries, addenda, reinspection and further work after issue (spec §6.11). */
export function Cpr35PostReportPanel({ job, role, onChanged, bare }: Omit<Props, "currentUserId">) {
  const ops = isOpsRole(role);
  const requests = job.postReportRequests ?? [];
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState("CLARIFICATION");
  const [description, setDescription] = useState("");
  const [feeRequired, setFeeRequired] = useState(false);
  const [feeAmount, setFeeAmount] = useState("");
  const [busy, setBusy] = useState(false);

  if (!job.reportDeliveredAt && requests.length === 0) return null;

  async function run(fn: () => Promise<unknown>, fallback: string, success?: string) {
    setBusy(true);
    try {
      await fn();
      if (success) toast.success(success);
      await onChanged();
    } catch (e) {
      toast.error(err(e, fallback));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Cpr35Frame title="After the report" icon={MessagesSquare} bare={bare}>
      <div className="space-y-4">
        <p className="text-xs text-ink-muted">The issued report and its audit trail are never changed. Further chargeable work becomes a linked matter.</p>
        {requests.length > 0 && (
          <ul className="space-y-2">
            {requests.map((r) => (
              <li key={r.id} className="space-y-2 rounded-lg border border-line px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-ink">{labelFrom(POST_REPORT_TYPES, r.type)}</span>
                  <span className="text-xs text-ink-muted">{formatDate(r.createdAt, true)}</span>
                  <span className="text-xs text-ink-muted">
                    · {r.status.replace(/_/g, " ").toLowerCase()}
                    {r.feeRequired ? ` · fee ${r.feeAmount ? `£${r.feeAmount}` : ""} ${r.feeStatus.toLowerCase()}` : " · no fee"}
                  </span>
                  {r.linkedJobId && (
                    <Link href={`/crm/jobs/${r.linkedJobId}`} className="text-xs text-brand hover:underline">
                      Linked matter
                    </Link>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-ink">{r.description}</p>
                {ops && r.status !== "CLOSED" && (
                  <div className="flex flex-wrap gap-2">
                    {r.feeRequired && r.feeStatus === "PENDING" && (
                      <>
                        <SecondaryButton type="button" size="small" className="w-auto" disabled={busy} onClick={() => void run(() => cpr35Api.updatePostReportRequest(job.id, r.id, { feeStatus: "APPROVED" }), "Could not update")}>
                          Fee approved
                        </SecondaryButton>
                        <SecondaryButton type="button" size="small" className="w-auto" disabled={busy} onClick={() => void run(() => cpr35Api.updatePostReportRequest(job.id, r.id, { feeStatus: "DECLINED" }), "Could not update")}>
                          Fee declined
                        </SecondaryButton>
                      </>
                    )}
                    {!r.linkedJobId && (!r.feeRequired || r.feeStatus === "APPROVED") && r.type !== "CLARIFICATION" && (
                      <SecondaryButton
                        type="button"
                        size="small"
                        className="w-auto"
                        disabled={busy}
                        onClick={() => void run(() => cpr35Api.openLinkedMatter(job.id, r.id), "Could not open the linked matter", "Linked matter opened")}
                      >
                        Open linked matter
                      </SecondaryButton>
                    )}
                    <SecondaryButton
                      type="button"
                      size="small"
                      className="w-auto"
                      disabled={busy}
                      onClick={() => void run(() => cpr35Api.updatePostReportRequest(job.id, r.id, { status: "CLOSED" }), "Could not close")}
                    >
                      Close
                    </SecondaryButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {ops && !adding && (
          <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setAdding(true)}>
            Record a request
          </SecondaryButton>
        )}
        {ops && adding && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <SelectField label="Request type" value={type} onChange={(e) => setType(e.target.value)} className="max-w-xs">
              {POST_REPORT_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
            <TextAreaField label="What was asked" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-16" />
            <label className="flex items-center gap-1.5 text-sm text-ink">
              <input type="checkbox" checked={feeRequired} onChange={(e) => setFeeRequired(e.target.checked)} /> Additional fee required
            </label>
            {feeRequired && <TextField label="Fee (£)" type="number" min="0" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} className="max-w-[10rem]" />}
            <div className="flex gap-2">
              <PrimaryButton
                type="button"
                className="w-auto px-6"
                disabled={busy || !description.trim()}
                onClick={() =>
                  void run(async () => {
                    await cpr35Api.addPostReportRequest(job.id, {
                      type,
                      description: description.trim(),
                      feeRequired,
                      feeAmount: feeRequired && feeAmount ? Number(feeAmount) : undefined,
                    });
                    setAdding(false);
                    setDescription("");
                    setFeeRequired(false);
                    setFeeAmount("");
                  }, "Could not record the request")
                }
              >
                Save request
              </PrimaryButton>
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setAdding(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </div>
        )}
      </div>
    </Cpr35Frame>
  );
}
