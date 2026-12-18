/** Visible survey job stages from JOB FLOW.docx. */
export const SURVEY_JOB_STAGES = [
  "PAID",
  "ACCESS_REQUESTED",
  "ACCESS_CONFIRMED",
  "INSPECTION_BOOKED",
  "INSPECTION_COMPLETE",
  "DATA_UPLOAD",
  "REPORT_QC",
  "REPORT_DELIVERED",
] as const;

export type SurveyJobStage = (typeof SURVEY_JOB_STAGES)[number];

export const SURVEY_STAGE_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting Payment",
  INSTRUCTION_RECEIVED: "Instruction Received",
  MATTER_READY: "Matter Ready",
  PAID: "Paid",
  ACCESS_REQUESTED: "Access Requested",
  ACCESS_CONFIRMED: "Surveyor Assigned",
  INSPECTION_BOOKED: "Inspection Booked",
  INSPECTION_COMPLETE: "Inspection Completed",
  DATA_UPLOAD: "Data Upload",
  REPORT_QC: "Quality Control",
  REPORT_DELIVERED: "Submit Report",
};

/** Fold removed survey stages onto the 8-step bar. Trade jobs are unchanged. */
export function canonicalSurveyStage(stage: string): string {
  if (stage === "REPORT_DRAFTING") return "DATA_UPLOAD";
  if (stage === "COMPLETED") return "REPORT_DELIVERED";
  return stage;
}

export function storedSurveyStage(jobType: string, stage: string): string {
  if (jobType === "TRADE_WORK") return stage;
  return canonicalSurveyStage(stage);
}

/** CPR35 wording on a few shared stages (spec §5.2, §6). */
const CPR35_STAGE_LABELS: Record<string, string> = {
  ACCESS_REQUESTED: "Access Arrangements",
  REPORT_QC: "Quality Assurance",
  REPORT_DELIVERED: "Report Submitted",
};

/** B2C post-payment bar: access is arranged directly with the client (spec §5.2). */
export const CPR35_B2C_STAGES = [
  "PAID",
  "ACCESS_CONFIRMED",
  "INSPECTION_BOOKED",
  "INSPECTION_COMPLETE",
  "DATA_UPLOAD",
  "REPORT_QC",
  "REPORT_DELIVERED",
] as const;

/** B2B: instruction route, then the shared operational stages. */
export const CPR35_B2B_STAGES = [
  "INSTRUCTION_RECEIVED",
  "MATTER_READY",
  "ACCESS_REQUESTED",
  "ACCESS_CONFIRMED",
  "INSPECTION_BOOKED",
  "INSPECTION_COMPLETE",
  "DATA_UPLOAD",
  "REPORT_QC",
  "REPORT_DELIVERED",
] as const;

/** The stage bar for a job: per job type and, for CPR35, per client type. */
export function stagesFor(jobType?: string | null, clientType?: string | null): readonly string[] {
  if (jobType === "CPR_35_REPORT") return clientType === "B2B" ? CPR35_B2B_STAGES : CPR35_B2C_STAGES;
  return SURVEY_JOB_STAGES;
}

export function formatJobStageLabel(stage: string, jobType?: string | null): string {
  const value = jobType === "TRADE_WORK" ? stage : canonicalSurveyStage(stage);
  if (jobType === "CPR_35_REPORT" && CPR35_STAGE_LABELS[value]) return CPR35_STAGE_LABELS[value];
  return (
    SURVEY_STAGE_LABELS[value] ??
    value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export const SURVEYOR_SETTABLE_STAGES = [
  "INSPECTION_COMPLETE",
  "DATA_UPLOAD",
  "REPORT_QC",
  "REPORT_DELIVERED",
] as const;

/** Jobs list “Completed” section — Inspection Completed and later (not trade). */
export function isCompletedJobsListStage(stage: string, jobType?: string | null): boolean {
  if (jobType === "TRADE_WORK") return false;
  const value = canonicalSurveyStage(stage);
  return (
    value === "INSPECTION_COMPLETE" ||
    value === "DATA_UPLOAD" ||
    value === "REPORT_QC" ||
    value === "REPORT_DELIVERED"
  );
}

/**
 * Assigned surveyor may set Inspection Completed / Data Upload / QC / Submit
 * Report once the job is at Inspection Booked or later. Paid / Access stay ops-only.
 */
export function surveyorMaySetSurveyStage(currentStage: string, targetStage: string): boolean {
  const current = canonicalSurveyStage(currentStage);
  const target = canonicalSurveyStage(targetStage);
  const bookedIdx = SURVEY_JOB_STAGES.indexOf("INSPECTION_BOOKED");
  const currentIdx = SURVEY_JOB_STAGES.indexOf(current as SurveyJobStage);
  if (currentIdx < bookedIdx) return false;
  return (SURVEYOR_SETTABLE_STAGES as readonly string[]).includes(target);
}

export function stageMoveEmailWarning(
  stage: string,
  jobType?: string | null,
  clientType?: string | null
): string | null {
  if (jobType === "CPR_35_REPORT") {
    if (stage === "ACCESS_REQUESTED") {
      return "This step does not email anyone. Use Send access request to contact whoever gives access.";
    }
    if (stage === "INSPECTION_BOOKED") {
      return clientType === "B2B"
        ? "This step does not email anyone. Press Confirm inspection afterwards to email the client."
        : "This emails the client a booking confirmation.";
    }
  }
  if (stage === "INSPECTION_BOOKED") {
    return "This emails the client a confirmation, with the surveyor in copy.";
  }
  if (stage === "INSPECTION_COMPLETE") {
    return "This emails the client that the inspection is done.";
  }
  return null;
}

export function stageMoveSilentDescription(stage: string, jobType?: string | null): string {
  const label = formatJobStageLabel(stage, jobType);
  return `This jumps to ${label} without sending emails or running that stage’s workflows. Use the stage bar later to trigger the next stage as normal.`;
}
