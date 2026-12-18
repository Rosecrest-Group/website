import { canonicalSurveyStage } from "@/crm/lib/jobStages";

type LayoutJob = {
  stage: string;
  clientType?: string | null;
  matterType?: string | null;
};

const BEFORE_BOOKING = ["PAID", "MATTER_READY", "ACCESS_REQUESTED", "ACCESS_CONFIRMED"];

/** The inspection is still being arranged, so access can be requested and the date changed. */
export function isBeforeBooking(stage: string): boolean {
  return BEFORE_BOOKING.includes(canonicalSurveyStage(stage));
}

/**
 * Which CPR35 sections sit in the Survey workflow card at this stage. Every section that is not
 * there is in the Matter file below it, so each one has a single place on the page.
 */
export function cpr35WorkflowSections(job: LayoutJob) {
  const stage = canonicalSurveyStage(job.stage);
  const is = (...stages: string[]) => stages.includes(stage);
  const arranging = isBeforeBooking(stage);
  const unclassified = !job.clientType || !job.matterType;

  return {
    matter: is("PENDING_PAYMENT", "INSTRUCTION_RECEIVED") || (unclassified && !is("CANCELLED")),
    access: arranging || is("INSPECTION_BOOKED"),
    inspection: arranging || is("INSPECTION_BOOKED"),
    documents: is("INSPECTION_COMPLETE", "DATA_UPLOAD"),
    report: is("DATA_UPLOAD", "REPORT_QC", "REPORT_DELIVERED"),
    postReport: is("REPORT_DELIVERED"),
  };
}

type AccessJob = {
  inspectionDate?: string | null;
  inspectionWindow?: string | null;
  parties?: { isAccessContact: boolean }[] | null;
};

/** What the API needs before it will send an access request, in the order staff fill it in. */
export function missingForAccessRequest(job: AccessJob): string[] {
  const missing: string[] = [];
  if (!(job.parties ?? []).some((p) => p.isAccessContact)) missing.push("add who gives access");
  if (!job.inspectionDate || !job.inspectionWindow?.trim()) {
    missing.push("save the inspection date and arrival window");
  }
  return missing;
}
