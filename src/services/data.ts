/**
 * Data service — mock implementation.
 * All functions return Promises. In-memory store; replace with Supabase in Phase 6.
 */

import type {
  Candidate,
  DocumentItem,
  Payment,
  FormTemplate,
  FormSubmission,
  TrainingCourse,
  Activity,
  DashboardStats,
  ReportType,
  ReportParams,
  ReportData,
  ColumnTemplate,
} from "./types";
import {
  MOCK_CANDIDATES,
  MOCK_COURSES,
  MOCK_ACTIVITIES,
  MOCK_REVENUE_DATA,
  MOCK_FORM_TEMPLATES,
  MOCK_FORM_SUBMISSIONS,
  MOCK_COLUMN_TEMPLATES,
} from "@/data/mock-data";

// Mutable in-memory store (cloned from mock data so we can mutate)
let candidates: Candidate[] = JSON.parse(JSON.stringify(MOCK_CANDIDATES));
let courses: TrainingCourse[] = JSON.parse(JSON.stringify(MOCK_COURSES));
let activities: Activity[] = JSON.parse(JSON.stringify(MOCK_ACTIVITIES));
let formTemplates: FormTemplate[] = JSON.parse(JSON.stringify(MOCK_FORM_TEMPLATES));
let formSubmissions: FormSubmission[] = JSON.parse(JSON.stringify(MOCK_FORM_SUBMISSIONS));
let columnTemplates: ColumnTemplate[] = JSON.parse(JSON.stringify(MOCK_COLUMN_TEMPLATES));

function delay<T>(value: T, ms = 0): Promise<T> {
  return ms ? new Promise((r) => setTimeout(() => r(value), ms)) : Promise.resolve(value);
}

// —— Candidates ——

export function getCandidates(): Promise<Candidate[]> {
  return delay([...candidates]);
}

export function getCandidateById(id: string): Promise<Candidate | null> {
  const c = candidates.find((x) => x.id === id) ?? null;
  return delay(c ? { ...c } : null);
}

export function createCandidate(candidate: Omit<Candidate, "id">): Promise<Candidate> {
  const id = `c${Date.now()}`;
  const newCandidate: Candidate = { ...candidate, id };
  candidates = [...candidates, newCandidate];
  return delay({ ...newCandidate });
}

export function updateCandidate(id: string, patch: Partial<Candidate>): Promise<Candidate | null> {
  const i = candidates.findIndex((c) => c.id === id);
  if (i === -1) return delay(null);
  candidates[i] = { ...candidates[i], ...patch };
  return delay({ ...candidates[i] });
}

export function deleteCandidate(id: string): Promise<boolean> {
  const before = candidates.length;
  candidates = candidates.filter((c) => c.id !== id);
  return delay(candidates.length < before);
}

// —— Pipeline (stages come from org config; we just move candidate) ——

export function moveCandidateToStage(candidateId: string, stageName: string): Promise<Candidate | null> {
  return updateCandidate(candidateId, {
    stage: stageName,
    stageDate: new Date().toISOString().slice(0, 10),
    daysInStage: 0,
  });
}

// —— Documents ——

export function getDocuments(candidateId: string): Promise<DocumentItem[]> {
  const c = candidates.find((x) => x.id === candidateId);
  return delay(c ? [...(c.documents ?? [])] : []);
}

export function updateDocument(
  candidateId: string,
  docNameOrIndex: string | number,
  updates: Partial<DocumentItem>
): Promise<DocumentItem | null> {
  const c = candidates.find((x) => x.id === candidateId);
  if (!c || !c.documents) return delay(null);
  const idx =
    typeof docNameOrIndex === "number"
      ? docNameOrIndex
      : c.documents.findIndex((d) => d.name === docNameOrIndex);
  if (idx === -1) return delay(null);
  c.documents[idx] = { ...c.documents[idx], ...updates };
  return delay({ ...c.documents[idx] });
}

// —— Forms ——

export function getForms(): Promise<FormTemplate[]> {
  return delay([...formTemplates]);
}

export function getFormById(id: string): Promise<FormTemplate | null> {
  const f = formTemplates.find((x) => x.id === id) ?? null;
  return delay(f ? { ...f } : null);
}

export function createForm(form: Omit<FormTemplate, "id">): Promise<FormTemplate> {
  const id = `form-${Date.now()}`;
  const newForm: FormTemplate = { ...form, id };
  formTemplates = [...formTemplates, newForm];
  return delay({ ...newForm });
}

export function updateForm(id: string, updates: Partial<FormTemplate>): Promise<FormTemplate | null> {
  const i = formTemplates.findIndex((f) => f.id === id);
  if (i === -1) return delay(null);
  formTemplates[i] = { ...formTemplates[i], ...updates, lastEdited: new Date().toISOString().slice(0, 10) };
  return delay({ ...formTemplates[i] });
}

export function deleteForm(id: string): Promise<boolean> {
  const before = formTemplates.length;
  formTemplates = formTemplates.filter((f) => f.id !== id);
  formSubmissions = formSubmissions.filter((s) => s.formId !== id);
  return delay(formTemplates.length < before);
}

// —— Column templates (reusable field sets) ——

export function getColumnTemplates(): Promise<ColumnTemplate[]> {
  return delay([...columnTemplates]);
}

export function createColumnTemplate(
  template: Omit<ColumnTemplate, "id">
): Promise<ColumnTemplate> {
  const id = `tmpl-${Date.now()}`;
  const next: ColumnTemplate = { ...template, id };
  columnTemplates = [...columnTemplates, next];
  return delay({ ...next });
}

export function updateColumnTemplate(
  id: string,
  updates: Partial<ColumnTemplate>
): Promise<ColumnTemplate | null> {
  const i = columnTemplates.findIndex((t) => t.id === id);
  if (i === -1) return delay(null);
  columnTemplates[i] = { ...columnTemplates[i], ...updates };
  return delay({ ...columnTemplates[i] });
}

export function deleteColumnTemplate(id: string): Promise<boolean> {
  const before = columnTemplates.length;
  columnTemplates = columnTemplates.filter((t) => t.id !== id);
  return delay(columnTemplates.length < before);
}

export function submitForm(
  formId: string,
  answers: Record<string, string | string[]>,
  options?: { candidateId?: string; candidateName?: string }
): Promise<FormSubmission> {
  const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  const submission: FormSubmission = {
    id,
    formId,
    answers,
    submittedAt: new Date().toISOString(),
    status: "new",
    ...(options?.candidateId && { candidateId: options.candidateId }),
    ...(options?.candidateName && { candidateName: options.candidateName }),
  };
  formSubmissions = [...formSubmissions, submission];
  return delay({ ...submission });
}

export function getSubmissions(formId: string): Promise<FormSubmission[]> {
  const list = formSubmissions.filter((s) => s.formId === formId);
  return delay([...list]);
}

// —— Payments ——

export function getPayments(candidateId: string): Promise<Payment[]> {
  const c = candidates.find((x) => x.id === candidateId);
  return delay(c ? [...(c.payments ?? [])] : []);
}

export function recordPayment(
  candidateId: string,
  payment: Omit<Payment, "id" | "candidateId">
): Promise<Payment> {
  const id = `p${Date.now()}`;
  const newPayment: Payment = { ...payment, id, candidateId };
  const c = candidates.find((x) => x.id === candidateId);
  if (c) {
    c.payments = [...(c.payments ?? []), newPayment];
    c.amountPaid = (c.amountPaid ?? 0) + payment.amount;
  }
  return delay({ ...newPayment });
}

// —— Messages ——

export function getMessages(candidateId: string): Promise<Candidate["messages"]> {
  const c = candidates.find((x) => x.id === candidateId);
  return delay(c ? [...(c.messages ?? [])] : []);
}

export function sendMessage(
  candidateId: string,
  message: { type: "whatsapp" | "email" | "note"; direction: "sent" | "received"; content: string }
): Promise<Candidate["messages"][0]> {
  const id = `m${Date.now()}`;
  const newMsg = {
    id,
    candidateId,
    ...message,
    date: new Date().toISOString(),
    status: "delivered" as const,
  };
  const c = candidates.find((x) => x.id === candidateId);
  if (c) {
    c.messages = [...(c.messages ?? []), newMsg];
  }
  return delay({ ...newMsg });
}

// —— Training ——

export function getCourses(): Promise<TrainingCourse[]> {
  return delay([...courses]);
}

export function getCourseById(id: string): Promise<TrainingCourse | null> {
  const co = courses.find((x) => x.id === id) ?? null;
  return delay(co ? { ...co } : null);
}

export function getStudents(courseId: string): Promise<{ candidateId: string; candidate: Candidate }[]> {
  const co = courses.find((x) => x.id === courseId);
  if (!co) return delay([]);
  const students = co.studentIds
    .map((cid) => {
      const candidate = candidates.find((c) => c.id === cid);
      return candidate ? { candidateId: cid, candidate } : null;
    })
    .filter(Boolean) as { candidateId: string; candidate: Candidate }[];
  return delay(students);
}

export function updateAttendance(
  _courseId: string,
  _candidateId: string,
  _record: Record<string, "present" | "absent" | "late">
): Promise<boolean> {
  return delay(true);
}

// —— Activity ——

export function getActivities(limit = 20): Promise<Activity[]> {
  const list = [...activities].slice(0, limit);
  return delay(list);
}

// —— Reports & dashboard ——

export function getReportData(reportType: ReportType, _params?: ReportParams): Promise<ReportData> {
  switch (reportType) {
    case "pipeline":
      return delay({ stages: [], counts: {} });
    case "financial":
      return delay({ revenue: MOCK_REVENUE_DATA, summary: {} });
    case "documents":
      return delay({ expiring: [], missing: [] });
    case "placements":
      return delay({ placed: 0, byDestination: {} });
    case "training":
      return delay({ courses: [...courses] });
    case "activity":
      return delay([...activities]);
    default:
      return delay({});
  }
}

export function getDashboardStats(): Promise<DashboardStats> {
  const totalCandidates = candidates.length;
  const deployed = candidates.filter((c) => c.stage === "Deployed").length;
  const onHold = candidates.filter((c) => c.stage === "On Hold").length;
  const inPipeline = totalCandidates - deployed - onHold;
  const totalRevenue = candidates.reduce((s, c) => s + (c.amountPaid ?? 0), 0);
  const thisMonth = new Date().getMonth();
  const revenueThisMonth = candidates.reduce((s, c) => {
    const paid = (c.payments ?? []).filter((p) => new Date(p.date).getMonth() === thisMonth);
    return s + paid.reduce((sum, p) => sum + p.amount, 0);
  }, 0);
  const stageCounts: Record<string, number> = {};
  candidates.forEach((c) => {
    stageCounts[c.stage] = (stageCounts[c.stage] ?? 0) + 1;
  });
  let expiringDocuments = 0;
  const thirtyDays = new Date();
  thirtyDays.setDate(thirtyDays.getDate() + 30);
  candidates.forEach((c) => {
    (c.documents ?? []).forEach((d) => {
      if (d.expiryDate && new Date(d.expiryDate) <= thirtyDays) expiringDocuments++;
    });
  });
  const totalExpenses = candidates.reduce(
    (s, c) => s + (c.expenses ?? []).reduce((es, e) => es + e.amount, 0),
    0
  );
  const totalOutstanding = candidates.reduce(
    (s, c) => s + Math.max(0, (c.totalFee ?? 0) - (c.amountPaid ?? 0)),
    0
  );
  return delay({
    totalCandidates,
    inPipeline,
    deployed,
    onHold,
    totalRevenue,
    revenueThisMonth,
    expiringDocuments,
    totalExpenses,
    totalOutstanding,
    stageCounts,
  });
}
