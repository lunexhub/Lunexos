/**
 * Convert between FormDefinition (flat fields, builder/FillForm) and FormTemplate (sections, API).
 */

import type { FormDefinition, FormField } from "@/data/forms";
import type { FormTemplate, FormSection, FormFieldDef } from "@/services/types";

export function formTemplateToDefinition(t: FormTemplate): FormDefinition {
  const fields: FormField[] = [];
  for (const section of t.sections ?? []) {
    fields.push({
      id: section.id,
      type: "sectionHeading",
      config: {
        heading: section.title,
        showDivider: true,
      },
    });
    for (const f of section.fields ?? []) {
      const config: Record<string, unknown> = {
        ...(f.config ?? {}),
        label: f.label,
        required: f.required,
        placeholder: f.placeholder,
        options: f.options,
      };
      if (f.type === "checkboxes" && "items" in (f.config ?? {})) {
        config.items = (f.config as { items?: { id: string; label: string }[] }).items;
      }
      const layout = (f.config as { layout?: { row: number; colSpan: number } })?.layout;
      fields.push({
        id: f.id,
        type: f.type as FormField["type"],
        config,
        ...(layout && { layout }),
      } as FormField);
    }
  }
  const sectionsCount = (t.sections ?? []).filter(
    (s) => (s.fields?.length ?? 0) > 0 || s.title
  ).length;
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    fields,
    status: t.status,
    lastEdited: t.lastEdited,
    sectionsCount,
    columnTemplateId: t.columnTemplateId,
    destination: t.destination,
  };
}

export function formDefinitionToTemplate(
  f: FormDefinition
): Omit<FormTemplate, "id"> & { id?: string } {
  const sections: FormSection[] = [];
  let currentSection: FormSection | null = null;

  if (f.fields.length === 0) {
    sections.push({ id: `sec-${Date.now()}`, title: "Section", fields: [] });
  }

  for (const field of f.fields) {
    const cfg = (field as FormField & { config?: Record<string, unknown> }).config ?? {};
    if (field.type === "sectionHeading") {
      currentSection = {
        id: field.id,
        title: (cfg.heading as string) ?? "Section",
        fields: [],
      };
      sections.push(currentSection);
    } else {
      if (!currentSection) {
        currentSection = {
          id: `sec-${Date.now()}`,
          title: "Section",
          fields: [],
        };
        sections.push(currentSection);
      }
      const def: FormFieldDef = {
        id: field.id,
        type: field.type,
        label: cfg.label as string | undefined,
        required: cfg.required as boolean | undefined,
        placeholder: cfg.placeholder as string | undefined,
        options: (cfg.options ?? cfg.items) as { id: string; label: string }[] | undefined,
        config: { ...cfg, ...(field.layout && { layout: field.layout }) },
      };
      currentSection.fields.push(def);
    }
  }

  const template: Omit<FormTemplate, "id"> & { id?: string } = {
    name: f.name,
    description: f.description,
    sections,
    status: f.status,
    lastEdited: f.lastEdited,
    columnTemplateId: f.columnTemplateId,
    destination: f.destination,
  };
  if (f.id && f.id !== "new-form") {
    template.id = f.id;
  }
  return template;
}
