/**
 * Form builder & CRUD backend abstraction.
 * Use this layer for the drag-and-drop builder and entries table.
 * Replace implementations with Google Apps Script (Code.gs) when deploying to GAS.
 */

import type { FormDefinition } from "@/data/forms";
import * as dataService from "./data";
import type { FormSubmission } from "./types";

/** Schema as stored (e.g. in a "Schemas" sheet or API). */
export interface StoredSchema {
  id: string;
  name: string;
  schema: FormDefinition;
  updatedAt: string;
}

/** Save form schema. In GAS this would write to a 'Schemas' sheet. */
export async function saveSchema(json: FormDefinition): Promise<StoredSchema> {
  const template = await import("@/lib/formConversion").then((m) => m.formDefinitionToTemplate(json));
  const existing = json.id && json.id !== "new-form" ? await dataService.getFormById(json.id) : null;
  const updatedAt = new Date().toISOString();
  if (existing) {
    const updated = await dataService.updateForm(json.id, { ...template, lastEdited: updatedAt.slice(0, 10) });
    return {
      id: updated!.id,
      name: updated!.name,
      schema: await import("@/lib/formConversion").then((m) => m.formTemplateToDefinition(updated!)),
      updatedAt,
    };
  }
  const { id: _omit, ...createPayload } = template;
  const created = await dataService.createForm(createPayload as Parameters<typeof dataService.createForm>[0]);
  const def = await import("@/lib/formConversion").then((m) => m.formTemplateToDefinition(created));
  return { id: created.id, name: created.name, schema: def, updatedAt };
}

/** Submit one entry (form response). In GAS this appends to the target sheet. */
export async function submitEntry(
  formId: string,
  formData: Record<string, string | string[]>,
  options?: { candidateId?: string; candidateName?: string }
): Promise<FormSubmission> {
  return dataService.submitForm(formId, formData, options);
}

/** Fetch all entries for a form. In GAS this reads from the target sheet. */
export async function fetchData(formId: string): Promise<FormSubmission[]> {
  return dataService.getSubmissions(formId);
}

/** Upload a file (base64). In GAS this would save to Google Drive and return file URL. */
export async function uploadFile(base64: string, fileName?: string): Promise<{ url: string }> {
  // Mock: in a real GAS backend you would decode base64, create a blob, save to Drive, return webViewLink.
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return Promise.resolve({
    url: `data:application/octet-stream;base64,${base64.slice(0, 64)}…`,
  });
}
