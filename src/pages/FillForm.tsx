import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useData } from "@/context/DataContext";
import type { FormDefinition, FormField, TextFormatting } from "@/data/forms";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormFieldRenderer } from "@/components/FormFieldRenderer";

type AnswersState = Record<string, string | string[] | boolean>;

const COL_SPAN_CLASSES = [
  "col-span-1", "col-span-2", "col-span-3", "col-span-4", "col-span-5", "col-span-6",
  "col-span-7", "col-span-8", "col-span-9", "col-span-10", "col-span-11", "col-span-12",
] as const;

function getFieldGridClass(field: FormField) {
  const layout = (field as { layout?: { colSpan?: number } }).layout;
  if (layout?.colSpan != null && layout.colSpan >= 1 && layout.colSpan <= 12) {
    return COL_SPAN_CLASSES[layout.colSpan - 1];
  }
  const cfg = (field as any).config as { width?: "full" | "half" | "third" };
  switch (cfg?.width) {
    case "half":
      return "col-span-12 md:col-span-6";
    case "third":
      return "col-span-12 md:col-span-4";
    default:
      return "col-span-12";
  }
}

export default function FillForm() {
  const { formId } = useParams<{ formId: string }>();
  const { getFormById, addSubmission } = useData();
  const [form, setForm] = useState<FormDefinition | null>(null);
  const [answers, setAnswers] = useState<AnswersState>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    if (!formId) return;
    const f = getFormById(formId);
    setForm(f ?? null);
  }, [formId, getFormById]);

  const handleChange = (fieldId: string, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
  };

  const requiredMissing = form?.fields.some((f) => {
    if (f.type === "sectionHeading" || f.type === "paragraph" || f.type === "divider") return false;
    const cfg = (f as FormField).config as { required?: boolean };
    if (!cfg?.required) return false;
    const v = answers[f.id];
    if (Array.isArray(v)) return v.length === 0;
    return !v || String(v).trim() === "";
  });
  const termsRequired =
    !!form?.fields.find((f) => f.type === "terms") &&
    (form.fields.find((f) => f.type === "terms") as any)?.config?.requireAgreement;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || submitting) return;
    const termsRequired = (form.fields.find((f) => f.type === "terms") as any)?.config?.requireAgreement;
    if (termsRequired && !agree) return;
    if (requiredMissing) return;
    setSubmitting(true);
    try {
      await addSubmission(form.id, answers);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (!formId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <p className="text-muted-foreground">Invalid form link.</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 text-gold animate-spin" />
          <p className="text-muted-foreground">Loading form…</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-xl shadow-card p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Thank you</h1>
          <p className="text-muted-foreground">
            Your responses have been submitted successfully. You may close this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="mx-auto max-w-2xl">
        <div className={cn("mb-6")}>
          <h1 className="text-2xl font-bold text-foreground">{form.name}</h1>
          {form.description && (
            <p className={cn("mt-1 text-sm text-muted-foreground")}>
              {form.description}
            </p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-card border border-border rounded-xl shadow-card p-6 space-y-6"
        >
          <div className="grid grid-cols-12 gap-4">
            {form.fields.map((field) => {
              const cfg = (field as FormField).config as any;
              const value = answers[field.id];
              const isRequired = cfg?.required && field.type !== "paragraph";
              const gridClass =
                field.type === "sectionHeading" || field.type === "divider"
                  ? "col-span-12"
                  : cn("col-span-12", getFieldGridClass(field as FormField));

              const isTermsField = field.type === "terms";

              return (
                <div key={field.id} className={gridClass}>
                  <FormFieldRenderer
                    field={field as FormField}
                    mode="fill"
                    value={
                      isTermsField
                        ? agree
                        : (value as string | string[] | boolean | undefined)
                    }
                    onChange={(val) => {
                      if (isTermsField) {
                        setAgree(Boolean(val));
                      } else {
                        handleChange(
                          field.id,
                          val as string | string[],
                        );
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-border">
            <Button
              type="submit"
              className="w-full gradient-gold text-primary-foreground shadow-gold h-10"
              disabled={submitting || requiredMissing || (termsRequired && !agree)}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
