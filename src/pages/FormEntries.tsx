import { useMemo, useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Search, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useData } from "@/context/DataContext";
import { fetchData, submitEntry } from "@/services/formBackend";
import type { FormDefinition, FormField } from "@/data/forms";
import type { FormSubmission } from "@/services/types";
import { cn } from "@/lib/utils";

type AnswersState = Record<string, string | string[]>;
type CsvMapping = Record<string, string | "skip">;
type TempletColumnDef = { header: string; fieldIds: string[] };

function renderFieldValue(value: string | string[] | undefined): string {
  if (value === undefined || value === null) return "—";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

function getFieldLabel(field: FormField): string {
  const cfg = (field as { config?: { label?: string; heading?: string; content?: string } }).config;
  return (cfg?.label ?? cfg?.heading ?? cfg?.content ?? field.type) as string;
}

const COL_SPAN_CLASSES = [
  "col-span-1", "col-span-2", "col-span-3", "col-span-4", "col-span-5", "col-span-6",
  "col-span-7", "col-span-8", "col-span-9", "col-span-10", "col-span-11", "col-span-12",
] as const;

function getFieldColSpanClass(field: FormField): string {
  const layout = (field as { layout?: { colSpan?: number } }).layout;
  const span = layout?.colSpan != null && layout.colSpan >= 1 && layout.colSpan <= 12
    ? layout.colSpan
    : 12;
  return COL_SPAN_CLASSES[span - 1];
}

export default function FormEntries() {
  const { id: formId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getFormById, templates } = useData();
  const [form, setForm] = useState<FormDefinition | null>(null);
  const [entries, setEntries] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [answers, setAnswers] = useState<AnswersState>({});
  const [submitting, setSubmitting] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvFileName, setCsvFileName] = useState("");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [csvMapping, setCsvMapping] = useState<CsvMapping>({});
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!formId) return;
    const f = getFormById(formId);
    setForm(f ?? null);
  }, [formId, getFormById]);

  useEffect(() => {
    if (!formId) return;
    setLoading(true);
    fetchData(formId)
      .then((list) => setEntries(list))
      .finally(() => setLoading(false));
  }, [formId]);

  const dataFields = useMemo(() => {
    if (!form) return [];
    return form.fields.filter(
      (f) =>
        f.type !== "sectionHeading" &&
        f.type !== "paragraph" &&
        f.type !== "divider" &&
        f.type !== "terms"
    );
  }, [form]);

  const columnTemplate = useMemo(
    () =>
      form?.columnTemplateId
        ? templates.find((t) => t.id === form.columnTemplateId) ?? null
        : null,
    [form, templates]
  );

  const { templetColumns, extraFields } = useMemo(() => {
    if (!form || !columnTemplate) {
      return { templetColumns: null as TempletColumnDef[] | null, extraFields: dataFields };
    }

    const templateFieldNames = columnTemplate.fields ?? [];
    const byColumnKey: Record<string, string[]> = {};
    const unmapped: FormField[] = [];

    dataFields.forEach((field) => {
      const cfg = (field as FormField).config as { columnKey?: string } | undefined;
      const columnKey = cfg?.columnKey?.trim();
      if (columnKey && templateFieldNames.includes(columnKey)) {
        if (!byColumnKey[columnKey]) byColumnKey[columnKey] = [];
        byColumnKey[columnKey].push(field.id);
      } else {
        unmapped.push(field);
      }
    });

    const cols: TempletColumnDef[] = templateFieldNames.map((name) => ({
      header: name,
      fieldIds: byColumnKey[name] ?? [],
    }));

    return { templetColumns: cols, extraFields: unmapped };
  }, [form, columnTemplate, dataFields]);

  const filteredEntries = useMemo(() => {
    if (!search.trim()) return entries;
    const q = search.toLowerCase().trim();
    return entries.filter((s) => {
      return Object.values(s.answers).some((v) => {
        const str = renderFieldValue(v);
        return str.toLowerCase().includes(q);
      });
    });
  }, [entries, search]);

  const handleChange = (fieldId: string, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formId || !form || submitting) return;
    setSubmitting(true);
    try {
      await submitEntry(formId, answers);
      const list = await fetchData(formId);
      setEntries(list);
      setAddOpen(false);
      setAnswers({});
    } finally {
      setSubmitting(false);
    }
  };

  function parseCsv(text: string): { headers: string[]; rows: string[][] } {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) return { headers: [], rows: [] };
    const splitLine = (line: string) => line.split(",").map((cell) => cell.trim());
    const headers = splitLine(lines[0]);
    const rows = lines.slice(1).map(splitLine);
    return { headers, rows };
  }

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const { headers, rows } = parseCsv(text);
      if (!headers.length) {
        setCsvError("Could not read any columns from this file.");
        setCsvHeaders([]);
        setCsvRows([]);
        setCsvMapping({});
        return;
      }
      setCsvHeaders(headers);
      setCsvRows(rows);
      // default mapping: try to auto-match by label (case/space insensitive)
      const lowerLabelToFieldId: Record<string, string> = {};
      dataFields.forEach((f) => {
        const label = getFieldLabel(f).toLowerCase().replace(/\s+/g, "");
        lowerLabelToFieldId[label] = f.id;
      });
      const initial: CsvMapping = {};
      headers.forEach((h) => {
        const key = h.toLowerCase().replace(/\s+/g, "");
        initial[h] = lowerLabelToFieldId[key] ?? "skip";
      });
      setCsvMapping(initial);
    };
    reader.onerror = () => {
      setCsvError("Failed to read file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleCsvImport = async () => {
    if (!formId || !form) return;
    if (!csvHeaders.length || !csvRows.length) {
      setCsvError("Please upload a CSV file first.");
      return;
    }
    setCsvImporting(true);
    setCsvError(null);
    try {
      // Build an array of [header, fieldId] pairs to import
      const activeMappings = csvHeaders
        .map<[string, string | "skip"]>((h) => [h, csvMapping[h] ?? "skip"])
        .filter(([, fieldId]) => fieldId !== "skip") as [string, string][];

      if (activeMappings.length === 0) {
        setCsvError("No columns are mapped. Select at least one field to import.");
        setCsvImporting(false);
        return;
      }

      for (const row of csvRows) {
        const rowAnswers: AnswersState = {};
        activeMappings.forEach(([header, fieldId]) => {
          const colIndex = csvHeaders.indexOf(header);
          if (colIndex === -1) return;
          const raw = row[colIndex] ?? "";
          const value = raw.trim();
          if (!value) return;
          rowAnswers[fieldId] = value;
        });
        if (Object.keys(rowAnswers).length > 0) {
          await submitEntry(formId, rowAnswers);
        }
      }
      const list = await fetchData(formId);
      setEntries(list);
      setCsvImporting(false);
      setCsvOpen(false);
      setCsvHeaders([]);
      setCsvRows([]);
      setCsvMapping({});
      setCsvFileName("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : "Failed to import CSV.");
      setCsvImporting(false);
    }
  };

  if (!formId) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Invalid form.</p>
        <Button variant="link" onClick={() => navigate("/forms")}>Back to Forms</Button>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="flex items-center justify-center min-h-[320px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 text-primary animate-spin" />
          <p className="text-muted-foreground">Loading form…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border px-6 py-4 bg-background rounded-t-[var(--radius)]">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/forms")}
            aria-label="Back to forms"
            className="rounded-[var(--radius)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">{form.name}</h1>
            <p className="text-sm text-muted-foreground">Entries · {filteredEntries.length} rows</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search entries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-48 sm:w-56 h-9 rounded-[var(--radius)] border-border bg-card"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="rounded-[var(--radius)] gap-2 h-9 px-3 border-border text-xs"
            onClick={() => setCsvOpen(true)}
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button
            onClick={() => setAddOpen(true)}
            className="rounded-[var(--radius)] gradient-gold text-primary-foreground shadow-gold gap-2 h-9 px-4"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="rounded-[var(--radius)] border border-border bg-card shadow-card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground text-sm">
              {entries.length === 0 ? "No entries yet." : "No entries match your search."}
              <br />
              <Button
                variant="link"
                className="mt-2 text-primary"
                onClick={() => setAddOpen(true)}
              >
                Add first entry
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-muted/30">
                  <TableHead className="text-muted-foreground font-medium rounded-tl-[var(--radius)]">
                    Submitted
                  </TableHead>
                  {templetColumns
                    ? (
                      <>
                        {templetColumns.map((col) => (
                          <TableHead
                            key={col.header}
                            className="text-muted-foreground font-medium"
                          >
                            {col.header}
                          </TableHead>
                        ))}
                        {extraFields.map((f) => (
                          <TableHead
                            key={f.id}
                            className="text-muted-foreground font-medium"
                          >
                            {getFieldLabel(f)}
                          </TableHead>
                        ))}
                      </>
                    )
                    : dataFields.map((f) => (
                      <TableHead
                        key={f.id}
                        className="text-muted-foreground font-medium"
                      >
                        {getFieldLabel(f)}
                      </TableHead>
                    ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.map((row) => (
                  <TableRow key={row.id} className="border-border hover:bg-muted/30">
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(row.submittedAt).toLocaleString()}
                    </TableCell>
                    {templetColumns
                      ? (
                        <>
                          {templetColumns.map((col) => {
                            const rawValues = col.fieldIds
                              .map((fieldId) => row.answers[fieldId])
                              .filter((v) => v !== undefined) as (string | string[])[];
                            const display =
                              rawValues.length === 0
                                ? "—"
                                : rawValues
                                    .map((v) => renderFieldValue(v))
                                    .filter((v) => v && v !== "—")
                                    .join(" / ") || "—";
                            return (
                              <TableCell key={col.header} className="text-sm">
                                {display}
                              </TableCell>
                            );
                          })}
                          {extraFields.map((f) => (
                            <TableCell key={f.id} className="text-sm">
                              {renderFieldValue(row.answers[f.id])}
                            </TableCell>
                          ))}
                        </>
                      )
                      : dataFields.map((f) => (
                        <TableCell key={f.id} className="text-sm">
                          {renderFieldValue(row.answers[f.id])}
                        </TableCell>
                      ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-[var(--radius)] border-border bg-card">
          <DialogHeader>
            <DialogTitle>Add entry</DialogTitle>
            <DialogDescription>Fill the form below. Data will be saved to this form&apos;s entries.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSubmit} className="mt-4">
            <div className="grid grid-cols-12 gap-4">
            {form.fields.map((field) => {
              const cfg = (field as FormField).config as Record<string, unknown>;
              const value = answers[field.id];
              const isRequired = Boolean(cfg?.required);
              const label = (cfg?.label as string) ?? field.type;
              const colSpanClass = getFieldColSpanClass(field as FormField);

              if (field.type === "sectionHeading" || field.type === "paragraph" || field.type === "divider" || field.type === "terms") {
                return null;
              }

              return (
                <div key={field.id} className={cn("space-y-2", colSpanClass)}>
                  <label className="block text-sm font-medium text-foreground">
                    {label}
                    {isRequired && <span className="text-destructive ml-0.5">*</span>}
                  </label>
                  {(field.type === "text" || field.type === "email" || field.type === "phone") && (
                    <Input
                      type={field.type === "email" ? "email" : "text"}
                      required={isRequired}
                      value={(value as string) ?? ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      className="rounded-[var(--radius)] border-border bg-background"
                      placeholder={(cfg?.placeholder as string) ?? ""}
                    />
                  )}
                  {field.type === "number" && (
                    <Input
                      type="number"
                      required={isRequired}
                      value={(value as string) ?? ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      className="rounded-[var(--radius)] border-border bg-background"
                      placeholder={(cfg?.placeholder as string) ?? ""}
                    />
                  )}
                  {field.type === "price" && (
                    <Input
                      type="number"
                      step="0.01"
                      required={isRequired}
                      value={(value as string) ?? ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      className="rounded-[var(--radius)] border-border bg-background"
                      placeholder={(cfg?.placeholder as string) ?? "0.00"}
                    />
                  )}
                  {field.type === "longText" && (
                    <textarea
                      required={isRequired}
                      value={(value as string) ?? ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      rows={3}
                      className={cn(
                        "w-full rounded-[var(--radius)] border border-input bg-background px-3 py-2 text-sm",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      )}
                      placeholder={(cfg?.placeholder as string) ?? ""}
                    />
                  )}
                  {field.type === "date" && (
                    <Input
                      type="date"
                      required={isRequired}
                      value={(value as string) ?? ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      className="rounded-[var(--radius)] border-border bg-background"
                    />
                  )}
                  {field.type === "dropdown" && (
                    <select
                      required={isRequired}
                      value={(value as string) ?? ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      className={cn(
                        "w-full h-10 rounded-[var(--radius)] border border-input bg-background px-3 text-sm",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      )}
                    >
                      <option value="">Select…</option>
                      {((cfg?.options as { id: string; label: string }[]) ?? []).map((opt) => (
                        <option key={opt.id} value={opt.label}>{opt.label}</option>
                      ))}
                    </select>
                  )}
                  {field.type === "radio" && (
                    <div className="space-y-1.5">
                      {((cfg?.options as { id: string; label: string }[]) ?? []).map((opt) => (
                        <label key={opt.id} className="flex items-center gap-2 text-sm cursor-pointer">
                          <input
                            type="radio"
                            name={field.id}
                            required={isRequired}
                            checked={(value as string) === opt.label}
                            onChange={() => handleChange(field.id, opt.label)}
                            className="rounded-full border-input text-primary"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {field.type === "checkboxes" && (
                    <div className="space-y-1.5">
                      {((cfg?.items as { id: string; label: string }[]) ?? []).map((item) => {
                        const arr = (value as string[]) ?? [];
                        const checked = arr.includes(item.label);
                        return (
                          <label key={item.id} className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked ? [...arr, item.label] : arr.filter((x) => x !== item.label);
                                handleChange(field.id, next);
                              }}
                              className="rounded border-input text-primary"
                            />
                            <span>{item.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  {(field.type === "fileUpload" || field.type === "image" || field.type === "signature") && (
                    <div className="rounded-[var(--radius)] border border-dashed border-border bg-muted/20 px-3 py-4 text-sm text-muted-foreground">
                      {field.type === "image" ? "Image upload" : field.type === "fileUpload" ? "File upload" : "Signature"} (captured in full form)
                    </div>
                  )}
                </div>
              );
            })}
            </div>
            <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} className="rounded-[var(--radius)]">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="rounded-[var(--radius)] gradient-gold text-primary-foreground shadow-gold">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save entry"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={csvOpen}
        onOpenChange={(open) => {
          setCsvOpen(open);
          if (!open) {
            setCsvHeaders([]);
            setCsvRows([]);
            setCsvMapping({});
            setCsvError(null);
            setCsvFileName("");
            if (fileInputRef.current) {
              fileInputRef.current.value = "";
            }
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-[var(--radius)] border-border bg-card">
          <DialogHeader>
            <DialogTitle>Import CSV / Excel</DialogTitle>
            <DialogDescription>
              Upload a CSV file, then map its columns to this form&apos;s fields. Each row will become a new entry.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Step 1 · Choose file</p>
              <div className="flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleCsvFileChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[var(--radius)] gap-2 h-9 px-3 border-border text-xs"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {csvFileName ? "Change file" : "Choose CSV file"}
                </Button>
                {csvFileName && (
                  <span className="text-xs text-muted-foreground truncate max-w-xs">
                    {csvFileName}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Step 2 · Map columns to form fields</p>
              {csvHeaders.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  After selecting a file, its header row will appear here for mapping.
                </p>
              ) : (
                <div className="border border-border rounded-[var(--radius)] overflow-hidden bg-background/40">
                  <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-px bg-border text-[11px] font-medium text-muted-foreground">
                    <div className="bg-muted/40 px-3 py-2">CSV column</div>
                    <div className="bg-muted/40 px-3 py-2">Map to form field</div>
                    <div className="bg-muted/40 px-3 py-2">First row sample</div>
                  </div>
                  <div className="max-h-[260px] overflow-y-auto">
                    {csvHeaders.map((header, idx) => {
                      const sample = csvRows[0]?.[idx] ?? "";
                      return (
                        <div
                          key={header + idx.toString()}
                          className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-px bg-border text-xs"
                        >
                          <div className="bg-card px-3 py-2 truncate">{header}</div>
                          <div className="bg-card px-3 py-1.5">
                            <Select
                              value={csvMapping[header] ?? "skip"}
                              onValueChange={(val) =>
                                setCsvMapping((prev) => ({
                                  ...prev,
                                  [header]: val as CsvMapping[string],
                                }))
                              }
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="Don't import" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="skip">Don&apos;t import</SelectItem>
                                {dataFields.map((f) => (
                                  <SelectItem key={f.id} value={f.id}>
                                    {getFieldLabel(f)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="bg-card px-3 py-2 truncate text-muted-foreground">
                            {sample || "—"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {csvError && (
              <p className="text-xs text-destructive bg-destructive/5 border border-destructive/30 rounded-md px-3 py-2">
                {csvError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-border mt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-[var(--radius)]"
                onClick={() => setCsvOpen(false)}
                disabled={csvImporting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="rounded-[var(--radius)] gradient-gold text-primary-foreground shadow-gold"
                onClick={handleCsvImport}
                disabled={csvImporting || !csvHeaders.length || !csvRows.length}
              >
                {csvImporting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Importing…
                  </>
                ) : (
                  "Import rows"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
