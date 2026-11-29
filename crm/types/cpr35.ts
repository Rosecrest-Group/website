/** CPR35 matter types shared by the job page, accounts and reporting. */

export type ClientType = "B2C" | "B2B";
export type MatterType = "HOUSING_DISREPAIR" | "CONTRACTOR_WORKS" | "NEIGHBOUR_DISPUTE" | "OTHER";
export type MatterCapacity = "CLAIMANT" | "DEFENDANT" | "JOINT" | "SJE" | "OTHER";

export interface SimpleTag {
  id: string;
  name: string;
  color: string;
}

export interface JobFlag {
  id: string;
  type: string;
  reason?: string | null;
  raisedAt: string;
  clearedAt?: string | null;
  clearNote?: string | null;
}

export interface ChecklistItem {
  id: string;
  label: string;
  status: "REQUESTED" | "RECEIVED" | "NOT_AVAILABLE" | "NOT_REQUIRED";
  essential: boolean;
  documentId?: string | null;
  note?: string | null;
  receivedAt?: string | null;
  receivedAfterInspection?: boolean;
}

export interface JobParty {
  id: string;
  role: string;
  name: string;
  organisation?: string | null;
  email?: string | null;
  phone?: string | null;
  isAccessContact: boolean;
  locationLabel?: string | null;
  notes?: string | null;
}

export interface JobInspection {
  id: string;
  status: "BOOKED" | "CONFIRMED" | "CANCELLED" | "UNSUCCESSFUL" | "COMPLETED";
  date: string;
  arrivalWindow?: string | null;
  reason?: string | null;
  feeDecision?: string | null;
  locationLabel?: string | null;
  confirmedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
}

export interface QcReview {
  id: string;
  documentId?: string | null;
  reportVersion?: number | null;
  decision: "APPROVED" | "RETURNED";
  comments?: string | null;
  amendmentDeadline?: string | null;
  reviewer?: { id: string; fullName: string } | null;
  createdAt: string;
}

export interface PostReportRequest {
  id: string;
  type: string;
  description: string;
  feeRequired: boolean;
  feeAmount?: string | number | null;
  feeStatus: string;
  status: "OPEN" | "IN_PROGRESS" | "CLOSED";
  linkedJobId?: string | null;
  closeNote?: string | null;
  createdAt: string;
}

export interface TermEntry {
  agreed: boolean;
  value: string;
}

export interface TermKey {
  key: string;
  label: string;
  hint: string;
}

export interface AccountTermsVersion {
  id: string;
  version: number;
  status: "DRAFT" | "AGREED" | "SUPERSEDED";
  terms: Record<string, TermEntry>;
  unagreed: string[];
  paymentTermsDays?: number | null;
  invoiceFrequency?: string | null;
  effectiveFrom?: string | null;
  reviewDate?: string | null;
  expiryDate?: string | null;
  agreedWithContact?: string | null;
  contractUrl?: string | null;
  changeReason?: string | null;
  changedByName?: string | null;
  createdAt: string;
}

export interface Cpr35JobFields {
  clientType?: ClientType | null;
  matterType?: MatterType | null;
  matterTypeOther?: string | null;
  clientReference?: string | null;
  capacity?: MatterCapacity | null;
  scopeSummary?: string | null;
  questionsToAddress?: string | null;
  specialInstructions?: string | null;
  conflictsCheckStatus?: string | null;
  documentReviewComplete?: boolean;
  accountId?: string | null;
  accessStatus?: string | null;
  accessRequestedAt?: string | null;
  accessAgreedAt?: string | null;
  inspectionConfirmedAt?: string | null;
  inspectionCompletedAt?: string | null;
  instructionReceivedAt?: string | null;
  matterReadyAt?: string | null;
  termsSnapshot?: {
    version?: number | null;
    status?: string;
    terms?: Record<string, TermEntry>;
    effectiveFrom?: string | null;
    paymentTermsDays?: number | null;
    invoiceFrequency?: string | null;
  } | null;
  termsSnapshotAt?: string | null;
  termsOverride?: Record<string, TermEntry> | null;
  termsOverrideReason?: string | null;
  termsOverrideAt?: string | null;
  reportFinalUrl?: string | null;
  reviewRequestDueAt?: string | null;
  reviewRequestTaskAt?: string | null;
  parentJobId?: string | null;
  tags?: { tag: SimpleTag }[];
  flags?: JobFlag[];
  checklistItems?: ChecklistItem[];
  parties?: JobParty[];
  inspections?: JobInspection[];
  qcReviews?: QcReview[];
  postReportRequests?: PostReportRequest[];
  account?: { id: string; legalName: string; billingEmail?: string | null; tags?: { tag: SimpleTag }[] } | null;
  parentJob?: { id: string; jobNumber: string } | null;
  linkedJobs?: { id: string; jobNumber: string; stage: string }[];
  tasks?: { id: string; title: string; dueAt?: string | null }[];
}

export interface Cpr35Meta {
  matterTypes: { value: MatterType; label: string }[];
  capacities: { value: MatterCapacity; label: string }[];
  partyRoles: { value: string; label: string }[];
  flagTypes: { value: string; label: string; manual: boolean }[];
  termKeys: TermKey[];
}

export interface Cpr35Summary {
  total: number;
  byClientType: { key: string; label: string; value: number }[];
  byMatterType: { key: string; label: string; value: number }[];
  byStage: { key: string; value: number }[];
  byFlag: { key: string; label: string; value: number }[];
  matterTags: { name: string; value: number }[];
  accountTags: { name: string; value: number }[];
  deadline: {
    notStarted: number;
    onTrack: number;
    atRisk: number;
    overdue: number;
    submittedOnTime: number;
    submittedLate: number;
  };
  attention: {
    id: string;
    jobNumber: string;
    propertyAddress: string;
    stage: string;
    clientType: string | null;
    account: string | null;
    flags: string[];
    clientDeadline: string | null;
  }[];
}

export interface ClientAccountMatter {
  id: string;
  jobNumber: string;
  stage: string;
  jobType: string;
  propertyAddress: string;
  propertyPostcode: string;
  clientReference?: string | null;
  matterType?: string | null;
  reportClientDeadline?: string | null;
  reportDeliveredAt?: string | null;
  createdAt: string;
  flags: string[];
}
