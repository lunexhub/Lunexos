/**
 * Data context — consumes services/data only.
 * Holds candidates, forms, submissions; all mutations go through service layer.
 */

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, type ReactNode } from "react";
import * as dataService from "@/services/data";
import type {
  Candidate,
  FormTemplate,
  FormSubmission,
  DashboardStats,
  Activity,
  TrainingCourse,
  ColumnTemplate,
} from "@/services/types";
import type { FormDefinition } from "@/data/forms";
import { formTemplateToDefinition, formDefinitionToTemplate } from "@/lib/formConversion";

export interface RevenueChartPoint {
  month: string;
  revenue: number;
}

interface DataContextType {
  candidates: Candidate[];
  setCandidates: React.Dispatch<React.SetStateAction<Candidate[]>>;
  updateCandidate: (id: string, patch: Partial<Candidate>) => Promise<void>;
  getCandidateById: (id: string) => Promise<Candidate | null>;
  createCandidate: (candidate: Omit<Candidate, "id">) => Promise<Candidate>;
  deleteCandidate: (id: string) => Promise<boolean>;

  templates: ColumnTemplate[];
  addTemplate: (template: Omit<ColumnTemplate, "id">) => Promise<ColumnTemplate>;
  updateTemplate: (id: string, updates: Partial<ColumnTemplate>) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;

  forms: FormDefinition[];
  formSubmissions: FormSubmission[];
  getFormById: (id: string) => FormDefinition | undefined;
  getSubmissionsForForm: (formId: string) => FormSubmission[];
  addForm: (form: FormDefinition) => Promise<FormDefinition>;
  updateForm: (id: string, updates: Partial<FormDefinition>) => Promise<void>;
  deleteForm: (id: string) => Promise<void>;
  addSubmission: (
    formId: string,
    answers: Record<string, string | string[]>,
    options?: { candidateId?: string; candidateName?: string }
  ) => Promise<FormSubmission>;
  applySubmissionToCandidate: (submissionId: string, candidateId: string) => Promise<void>;
  createCandidateFromSubmission: (submissionId: string) => Promise<Candidate | null>;

  dashboardStats: DashboardStats | null;
  activities: Activity[];
  revenueChartData: RevenueChartPoint[];
  courses: TrainingCourse[];

  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [templates, setTemplates] = useState<ColumnTemplate[]>([]);
  const [forms, setForms] = useState<FormDefinition[]>([]);
  const [formSubmissions, setFormSubmissions] = useState<FormSubmission[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [revenueChartData, setRevenueChartData] = useState<RevenueChartPoint[]>([]);
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [c, f, stats, acts, financial, coursesList, columnTemplatesList] = await Promise.all([
        dataService.getCandidates(),
        dataService.getForms(),
        dataService.getDashboardStats(),
        dataService.getActivities(20),
        dataService.getReportData("financial"),
        dataService.getCourses(),
        dataService.getColumnTemplates(),
      ]);
      setCandidates(c);
      setTemplates(columnTemplatesList);
      setForms(f.map(formTemplateToDefinition));
      const allSubs = await Promise.all(f.map((form) => dataService.getSubmissions(form.id)));
      setFormSubmissions(allSubs.flat());
      setDashboardStats(stats);
      setActivities(acts);
      const rev = (financial as { revenue?: RevenueChartPoint[] })?.revenue ?? [];
      setRevenueChartData(Array.isArray(rev) ? rev : []);
      setCourses(coursesList);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const updateCandidate = useCallback(async (id: string, patch: Partial<Candidate>) => {
    const updated = await dataService.updateCandidate(id, patch);
    if (updated) setCandidates((prev) => prev.map((c) => (c.id === id ? updated : c)));
  }, []);

  const getCandidateById = useCallback((id: string) => dataService.getCandidateById(id), []);

  const createCandidate = useCallback(async (candidate: Omit<Candidate, "id">) => {
    const created = await dataService.createCandidate(candidate);
    setCandidates((prev) => [...prev, created]);
    return created;
  }, []);

  const deleteCandidate = useCallback(async (id: string) => {
    const ok = await dataService.deleteCandidate(id);
    if (ok) setCandidates((prev) => prev.filter((c) => c.id !== id));
    return ok;
  }, []);

  const addTemplate = useCallback(
    async (template: Omit<ColumnTemplate, "id">) => {
      const created = await dataService.createColumnTemplate(template);
      setTemplates((prev) => [...prev, created]);
      return created;
    },
    []
  );

  const updateTemplate = useCallback(
    async (id: string, updates: Partial<ColumnTemplate>) => {
      const updated = await dataService.updateColumnTemplate(id, updates);
      if (updated) {
        setTemplates((prev) => prev.map((t) => (t.id === id ? updated : t)));
      }
    },
    []
  );

  const deleteTemplate = useCallback(async (id: string) => {
    const ok = await dataService.deleteColumnTemplate(id);
    if (ok) setTemplates((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const getFormById = useCallback(
    (id: string) => forms.find((f) => f.id === id),
    [forms]
  );

  const getSubmissionsForForm = useCallback(
    (formId: string) => formSubmissions.filter((s) => s.formId === formId),
    [formSubmissions]
  );

  const addForm = useCallback(async (form: FormDefinition) => {
    const template = formDefinitionToTemplate(form) as Omit<FormTemplate, "id">;
    const created = await dataService.createForm(template);
    const def = formTemplateToDefinition(created);
    setForms((prev) => [...prev, def]);
    return def;
  }, []);

  const updateForm = useCallback(async (id: string, updates: Partial<FormDefinition>) => {
    const current = forms.find((f) => f.id === id);
    if (!current) return;
    const merged: FormDefinition = { ...current, ...updates };
    const template = formDefinitionToTemplate(merged) as FormTemplate;
    const updated = await dataService.updateForm(id, template);
    if (updated) {
      const def = formTemplateToDefinition(updated);
      setForms((prev) => prev.map((f) => (f.id === id ? def : f)));
    }
  }, [forms]);

  const deleteForm = useCallback(async (id: string) => {
    await dataService.deleteForm(id);
    setForms((prev) => prev.filter((f) => f.id !== id));
    setFormSubmissions((prev) => prev.filter((s) => s.formId !== id));
  }, []);

  const addSubmission = useCallback(
    async (
      formId: string,
      answers: Record<string, string | string[]>,
      options?: { candidateId?: string; candidateName?: string }
    ) => {
      const submission = await dataService.submitForm(formId, answers, options);
      setFormSubmissions((prev) => [...prev, submission]);
      return submission;
    },
    []
  );

  const applySubmissionToCandidate = useCallback(
    async (submissionId: string, candidateId: string) => {
      const submission = formSubmissions.find((s) => s.id === submissionId);
      if (!submission) return;
      const form = forms.find((f) => f.id === submission.formId);
      if (!form) return;
      const candidate = candidates.find((c) => c.id === candidateId);
      if (!candidate) return;
      const patch: Partial<Candidate> = {};
      const usedColumnKeys = new Set<string>();
      const keyFromLabel: Record<string, keyof Candidate> = {
        firstname: "firstName",
        lastname: "lastName",
        dateofbirth: "dateOfBirth",
        nationality: "nationality",
        idnumber: "idNumber",
        passportnumber: "passportNumber",
        passportexpiry: "passportExpiry",
        phone: "phone",
        email: "email",
        whatsapp: "whatsapp",
        address: "address",
        emergencycontact: "emergencyContact",
        emergencyphone: "emergencyPhone",
        destination: "destination",
        jobcategory: "jobCategory",
        notes: "notes",
      };
      for (const [fieldId, answer] of Object.entries(submission.answers)) {
        const field = form.fields.find((f) => f.id === fieldId);
        const cfg = (field as { config?: { candidateFieldKey?: keyof Candidate; label?: string; columnKey?: string } })?.config;
        const value = Array.isArray(answer) ? answer.join(", ") : String(answer ?? "").trim();
        if (!value) continue;
        const key = cfg?.candidateFieldKey ?? (cfg?.label ? keyFromLabel[cfg.label.toLowerCase().replace(/\s+/g, "")] : undefined);
        if (key) (patch as Record<string, unknown>)[key] = value;
        const columnKey = cfg?.columnKey;
        if (columnKey && value) {
          usedColumnKeys.add(columnKey);
        }
      }
      const destination = (form as { destination?: { primary?: string; pipelineStage?: string } }).destination;
      if (destination?.primary === "person" && destination.pipelineStage) {
        (patch as Record<string, unknown>).stage = destination.pipelineStage;
        (patch as Record<string, unknown>).stageDate = new Date().toISOString().slice(0, 10);
        (patch as Record<string, unknown>).daysInStage = 0;
      }
      const columnTemplateId = (form as { columnTemplateId?: string }).columnTemplateId;
      const usedColumnKeysArray = Array.from(usedColumnKeys);
      const hasTempletMeta = Boolean(columnTemplateId || usedColumnKeysArray.length);
      if (hasTempletMeta) {
        const existingSources = (candidate as Candidate & { sources?: unknown[] }).sources ?? [];
        const sourceEntry = {
          kind: "form_submission" as const,
          formId: form.id,
          submissionId,
          columnTemplateId,
          columnKeys: usedColumnKeysArray,
          at: new Date().toISOString(),
        };
        (patch as Record<string, unknown>).sources = [...existingSources, sourceEntry];
      }
      if (Object.keys(patch).length > 0) await updateCandidate(candidateId, patch);
      setFormSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: "reviewed" as const,
                appliedToCandidateId: candidateId,
                columnTemplateId: columnTemplateId ?? s.columnTemplateId,
                columnKeys: Array.from(
                  new Set([...(s.columnKeys ?? []), ...usedColumnKeysArray])
                ),
              }
            : s
        )
      );
    },
    [formSubmissions, forms, candidates, updateCandidate]
  );

  const createCandidateFromSubmission = useCallback(
    async (submissionId: string) => {
      const submission = formSubmissions.find((s) => s.id === submissionId);
      if (!submission) return null;
      const form = forms.find((f) => f.id === submission.formId);
      if (!form) return null;

      const keyFromLabel: Record<string, keyof Candidate> = {
        firstname: "firstName",
        lastname: "lastName",
        dateofbirth: "dateOfBirth",
        nationality: "nationality",
        idnumber: "idNumber",
        passportnumber: "passportNumber",
        passportexpiry: "passportExpiry",
        phone: "phone",
        email: "email",
        whatsapp: "whatsapp",
        address: "address",
        emergencycontact: "emergencyContact",
        emergencyphone: "emergencyPhone",
        destination: "destination",
        jobcategory: "jobCategory",
        notes: "notes",
      };

      const today = new Date().toISOString().slice(0, 10);
      const destination = (form as { destination?: { primary?: string; pipelineStage?: string } }).destination;
      const initialStage = destination?.primary === "person" && destination.pipelineStage ? destination.pipelineStage : "New";
      const usedColumnKeys = new Set<string>();

      const base: Omit<Candidate, "id"> = {
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        nationality: "",
        idNumber: "",
        passportNumber: "",
        passportExpiry: "",
        phone: "",
        email: "",
        whatsapp: "",
        address: "",
        emergencyContact: "",
        emergencyPhone: "",
        destination: "",
        jobCategory: "",
        stage: initialStage,
        stageDate: today,
        daysInStage: 0,
        assignedStaff: "",
        avatar: "",
        totalFee: 0,
        amountPaid: 0,
        documents: [],
        payments: [],
        stageHistory: [],
        notes: "",
        messages: [],
        courseId: undefined,
      };

      for (const [fieldId, answer] of Object.entries(submission.answers)) {
        const field = form.fields.find((f) => f.id === fieldId);
        const cfg = (field as { config?: { candidateFieldKey?: keyof Candidate; label?: string; columnKey?: string } })?.config;
        const value = Array.isArray(answer) ? answer.join(", ") : String(answer ?? "").trim();
        if (!value) continue;
        const key = cfg?.candidateFieldKey ?? (cfg?.label ? keyFromLabel[cfg.label.toLowerCase().replace(/\s+/g, "")] : undefined);
        if (key) (base as Record<string, unknown>)[key] = value;
        const columnKey = cfg?.columnKey;
        if (columnKey && value) {
          usedColumnKeys.add(columnKey);
        }
      }

      const columnTemplateId = (form as { columnTemplateId?: string }).columnTemplateId;
      const usedColumnKeysArray = Array.from(usedColumnKeys);
      const hasTempletMeta = Boolean(columnTemplateId || usedColumnKeysArray.length);
      if (hasTempletMeta) {
        (base as Record<string, unknown>).sources = [
          {
            kind: "form_submission" as const,
            formId: form.id,
            submissionId,
            columnTemplateId,
            columnKeys: usedColumnKeysArray,
            at: new Date().toISOString(),
          },
        ];
      }

      const created = await createCandidate(base);
      setFormSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: "reviewed" as const,
                appliedToCandidateId: created.id,
                columnTemplateId: columnTemplateId ?? s.columnTemplateId,
                columnKeys: Array.from(
                  new Set([...(s.columnKeys ?? []), ...usedColumnKeysArray])
                ),
              }
            : s
        )
      );
      return created;
    },
    [formSubmissions, forms, createCandidate]
  );

  const value = useMemo<DataContextType>(
    () => ({
      candidates,
      setCandidates,
      updateCandidate,
      getCandidateById,
      createCandidate,
      deleteCandidate,
      templates,
      addTemplate,
      updateTemplate,
      deleteTemplate,
      forms,
      formSubmissions,
      getFormById,
      getSubmissionsForForm,
      addForm,
      updateForm,
      deleteForm,
      addSubmission,
      applySubmissionToCandidate,
      createCandidateFromSubmission,
      dashboardStats,
      activities,
      revenueChartData,
      courses,
      isLoading,
      error,
      refetch,
    }),
    [
      candidates,
      updateCandidate,
      getCandidateById,
      createCandidate,
      deleteCandidate,
      templates,
      addTemplate,
      updateTemplate,
      deleteTemplate,
      forms,
      formSubmissions,
      getFormById,
      getSubmissionsForForm,
      addForm,
      updateForm,
      deleteForm,
      addSubmission,
      applySubmissionToCandidate,
      createCandidateFromSubmission,
      dashboardStats,
      activities,
      revenueChartData,
      courses,
      isLoading,
      error,
      refetch,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (ctx === undefined) throw new Error("useData must be used within DataProvider");
  return ctx;
}
