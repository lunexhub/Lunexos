/**
 * LunexOS service layer types.
 * All domain entities and DTOs used by services — industry-agnostic.
 */

// —— Organisation & config ——

export interface Organisation {
  id: string;
  name: string;
  industry: string;
  industryKey: string;
  logo?: string;
  onboardingComplete: boolean;
  settings: OrganisationSettings;
  createdAt: string;
}

export interface OrganisationSettings {
  pipelineStages: PipelineStage[];
  documentTypes: DocumentTypeConfig[];
  skillCategories: string[];
  terminology: Terminology;
  destinations: string[];
}

export interface PipelineStage {
  id: string;
  name: string;
  colour: string;
  order: number;
  description?: string;
}

export interface DocumentTypeConfig {
  id: string;
  name: string;
  required: boolean;
  hasExpiry: boolean;
}

export interface Terminology {
  candidate: string;
  candidatePlural: string;
  trainee?: string;
  traineePlural?: string;
  course?: string;
  coursePlural?: string;
  placement?: string;
  pipeline?: string;
}

export interface IndustryConfig {
  key: string;
  name: string;
  pipelineStages: Omit<PipelineStage, "id">[];
  documentTypes: Omit<DocumentTypeConfig, "id">[];
  skillCategories: string[];
  terminology: Terminology;
  destinations: string[];
}

// —— User & session ——

export interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "recruiter" | "staff";
  organisationId: string;
  avatar?: string;
}

export interface Session {
  user: User;
  organisation: Organisation;
  expiresAt: string;
}

// —— Candidate ——

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  nationality: string;
  idNumber: string;
  passportNumber: string;
  passportExpiry: string;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  destination: string;
  jobCategory: string;
  stage: string;
  stageDate: string;
  daysInStage: number;
  assignedStaff: string;
  avatar: string;
  totalFee: number;
  amountPaid: number;
  documents: DocumentItem[];
  payments: Payment[];
  stageHistory: StageHistoryItem[];
  notes: string;
  messages: Message[];
  courseId?: string;
  /** Whether this candidate can log in to the student portal. */
  portalEnabled?: boolean;
  /** Email used for student portal login (defaults to candidate email if not set). */
  portalEmail?: string;
  /** ISO timestamp of the candidate's last student-portal login. */
  lastPortalLogin?: string;
  /**
   * Optional origin history for this candidate.
   * Used for analytics, filters, and distinguishing CSV vs template-created records.
   */
  sources?: CandidateSource[];
  expenses?: Expense[];
}

export interface DocumentItem {
  id?: string;
  name: string;
  status: "Not Uploaded" | "Uploaded" | "Verified" | "Expired";
  expiryDate?: string;
  uploadDate?: string;
  url?: string;
}

export interface Payment {
  id: string;
  candidateId: string;
  date: string;
  amount: number;
  type?: string;
  method: string;
  reference: string;
  currency: string;
}

export type ExpenseCategory = "mfa" | "clinic" | "zimsec" | "transport" | "accommodation" | "visa" | "other";

export interface Expense {
  id: string;
  candidateId?: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  reference?: string;
  currency: string;
}

export interface StageHistoryItem {
  stage: string;
  enteredDate: string;
  exitDate?: string;
  notes: string;
}

export interface Message {
  id: string;
  candidateId: string;
  type: "whatsapp" | "email" | "note";
  direction: "sent" | "received";
  content: string;
  date: string;
  status: "delivered" | "read" | "pending";
}

export type CandidateSourceKind = "manual" | "candidates_csv" | "form_submission";

export interface CandidateSource {
  kind: CandidateSourceKind;
  /** Optional form id when source is a form submission. */
  formId?: string;
  /** Optional submission id when source is a specific submission row. */
  submissionId?: string;
  /** Optional templet attached to the originating form. */
  columnTemplateId?: string;
  /** Column keys from the templet that were populated for this candidate. */
  columnKeys?: string[];
  /** ISO timestamp when this source was applied. */
  at: string;
}

// —— Forms ——

export type FormStatus = "draft" | "active";

export type TemplatePrimaryDestination = "person" | "organisation" | "programme" | "standalone";

export interface FormTemplateDestination {
  primary: TemplatePrimaryDestination;
  pipelineName?: string;
  pipelineStage?: string;
  programmeId?: string;
  tags?: string[];
}

export interface FormTemplate {
  id: string;
  name: string;
  description?: string;
  sections: FormSection[];
  status: FormStatus;
  lastEdited: string;
   /** Optional ColumnTemplate (templet) this form is attached to. */
  columnTemplateId?: string;
  destination?: FormTemplateDestination;
}

export interface FormSection {
  id: string;
  title: string;
  fields: FormFieldDef[];
}

export interface FormFieldConfig extends Record<string, unknown> {
  /** Optional candidate field mapping key (kept loose in service layer). */
  candidateFieldKey?: string;
  /** Optional key of a column from an attached ColumnTemplate (templet). */
  columnKey?: string;
  /** Optional grid layout information for admin/back-office entry views. */
  layout?: { row: number; colSpan: number };
}

export interface FormFieldDef {
  id: string;
  type: string;
  label?: string;
  required?: boolean;
  placeholder?: string;
  options?: { id: string; label: string }[];
  config?: FormFieldConfig;
}

export interface FormSubmission {
  id: string;
  formId: string;
  candidateId?: string;
  candidateName?: string;
  answers: Record<string, string | string[]>;
  submittedAt: string;
  status: "new" | "reviewed";
  appliedToCandidateId?: string;
  /** Optional templet attached to the form at the time of submission. */
  columnTemplateId?: string;
  /** Column keys from the templet that were populated in this submission. */
  columnKeys?: string[];
}

// —— Column templates (reusable field sets) ——

export type ColumnTemplateFolderType = "documents" | "images" | "videos" | "general";

export interface ColumnTemplateFolder {
  id: string;
  name: string;
  type: ColumnTemplateFolderType;
}

export interface ColumnTemplate {
  id: string;
  name: string;
  /** Human-readable column labels that can be reused across forms / datasets. */
  fields: string[];
  /** Optional logical folders associated with this template (for documents, images, etc.). */
  folders: ColumnTemplateFolder[];
}

// —— Training ——

export interface TrainingCourse {
  id: string;
  name: string;
  intakeDate: string;
  endDate: string;
  enrolled: number;
  capacity: number;
  instructor?: string;
  totalHours: number;
  studentIds: string[];
  graduateIds: string[];
}

export interface Student {
  id: string;
  candidateId: string;
  courseId: string;
  enrolledAt: string;
  attendanceRecord: Record<string, "present" | "absent" | "late">;
  progress: number;
  graduated: boolean;
  graduatedAt?: string;
}

// —— Activity & reports ——

export interface Activity {
  id: string;
  action: string;
  candidateId?: string;
  candidateName?: string;
  userId: string;
  userName: string;
  timestamp: string;
  type: "stage_change" | "payment" | "document" | "message" | "system";
}

export interface DashboardStats {
  totalCandidates: number;
  inPipeline: number;
  deployed: number;
  onHold: number;
  totalRevenue: number;
  revenueThisMonth: number;
  expiringDocuments: number;
  totalExpenses: number;
  totalOutstanding: number;
  stageCounts: Record<string, number>;
}

export type ReportType =
  | "pipeline"
  | "financial"
  | "documents"
  | "placements"
  | "training"
  | "activity";

export interface ReportParams {
  fromDate?: string;
  toDate?: string;
  stageId?: string;
  candidateId?: string;
}

export type ReportData = Record<string, unknown> | unknown[];
