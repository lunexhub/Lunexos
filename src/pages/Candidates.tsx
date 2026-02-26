import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Clock, UserPlus, Upload, Download, ChevronDown, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CandidateFieldKey } from "@/data/forms";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type CsvMapping = Record<string, CandidateFieldKey | "skip">;

/** Map a template field label to a candidate field key. */
const LABEL_TO_CANDIDATE_KEY: Record<string, CandidateFieldKey> = {
  "first name": "firstName",
  "last name": "lastName",
  "date of birth": "dateOfBirth",
  nationality: "nationality",
  "id number": "idNumber",
  "passport number": "passportNumber",
  "passport expiry": "passportExpiry",
  phone: "phone",
  email: "email",
  whatsapp: "whatsApp",
  address: "address",
  "emergency contact": "emergencyContact",
  "emergency phone": "emergencyPhone",
  destination: "destination",
  "job category": "jobCategory",
  notes: "notes",
} as unknown as Record<string, CandidateFieldKey>;

/** Derive an HTML input type from the field label. */
function inputTypeForLabel(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("email")) return "email";
  if (l.includes("phone") || l.includes("whatsapp")) return "tel";
  if (l.includes("date") || l.includes("expiry")) return "date";
  return "text";
}

/** Return only fillable fields (exclude computed / read-only labels). */
const READ_ONLY_LABELS = new Set([
  "current stage", "stage date", "days in stage", "assigned staff",
  "total fee", "amount paid", "balance", "last message",
  "passport status", "national id status", "police clearance status",
  "medical certificate status", "yellow fever card status", "cv status",
  "photos status", "mfa attestation status",
]);

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const CANDIDATE_IMPORT_FIELDS: { key: CandidateFieldKey; label: string; aliases: string[] }[] = [
  { key: "firstName", label: "First name", aliases: ["firstname", "first"] },
  { key: "lastName", label: "Last name", aliases: ["lastname", "surname", "last"] },
  { key: "dateOfBirth", label: "Date of birth", aliases: ["dob", "dateofbirth", "birthdate"] },
  { key: "nationality", label: "Nationality", aliases: [] },
  { key: "idNumber", label: "ID number", aliases: ["id", "idno", "idnumber"] },
  { key: "passportNumber", label: "Passport number", aliases: ["passport", "passportno"] },
  { key: "passportExpiry", label: "Passport expiry", aliases: ["passportexpiry", "passportexp"] },
  { key: "phone", label: "Phone", aliases: ["phone", "mobile", "cell"] },
  { key: "email", label: "Email", aliases: ["emailaddress"] },
  { key: "whatsapp", label: "WhatsApp", aliases: ["whatsappnumber"] },
  { key: "address", label: "Address", aliases: ["residentialaddress"] },
  { key: "emergencyContact", label: "Emergency contact", aliases: ["emergencyname"] },
  { key: "emergencyPhone", label: "Emergency phone", aliases: ["emergencyphone"] },
  { key: "destination", label: "Destination", aliases: [] },
  { key: "jobCategory", label: "Job category", aliases: ["job", "role"] },
  { key: "notes", label: "Notes", aliases: ["remarks", "comments"] },
];

export default function Candidates() {
  const navigate = useNavigate();
  const { organisation } = useAuth();
  const { candidates, isLoading, error, refetch, createCandidate, templates, updateCandidate } =
    useData();

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [destFilter, setDestFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [importOpen, setImportOpen] = useState(false);
  const [importTemplateId, setImportTemplateId] = useState<string>("__none__");
  const [newFormDialogOpen, setNewFormDialogOpen] = useState(false);
  const [newFormTemplateId, setNewFormTemplateId] = useState<string>("__none__");
  const [csvFileName, setCsvFileName] = useState("");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [csvMapping, setCsvMapping] = useState<CsvMapping>({});
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "spreadsheet">("cards");
  const [spreadsheetTemplateId, setSpreadsheetTemplateId] = useState<string | null>(null);
  const [editDrafts, setEditDrafts] = useState<Record<string, string>>({});
  const [activeCell, setActiveCell] = useState<string | null>(null);

  // Template-backed form: step "pick" → "fill"
  const [templateFormStep, setTemplateFormStep] = useState<"pick" | "fill">("pick");
  const [templateFormAnswers, setTemplateFormAnswers] = useState<Record<string, string>>({});
  const [templateFormSubmitting, setTemplateFormSubmitting] = useState(false);

  const terminology = organisation?.settings?.terminology;
  const candidatePlural = terminology?.candidatePlural ?? "Candidates";
  const pipelineStages = organisation?.settings?.pipelineStages ?? [];
  const stageNames = useMemo(
    () => pipelineStages.map((s) => s.name),
    [pipelineStages]
  );
  const stageColourMap = useMemo(
    () => Object.fromEntries(pipelineStages.map((s) => [s.name, s.colour])),
    [pipelineStages]
  );
  const destinations = useMemo(
    () => [...new Set(candidates.map((c) => c.destination).filter(Boolean))].sort(),
    [candidates]
  );

  const selectedSpreadsheetTemplate = useMemo(
    () =>
      spreadsheetTemplateId
        ? templates.find((t) => t.id === spreadsheetTemplateId) ?? null
        : null,
    [spreadsheetTemplateId, templates]
  );

  const spreadsheetColumns = useMemo(() => {
    if (!selectedSpreadsheetTemplate) return [] as { header: string; field: CandidateFieldKey }[];

    const headerMap: Record<string, CandidateFieldKey> = {};
    CANDIDATE_IMPORT_FIELDS.forEach((f) => {
      const base = normalizeHeader(f.label);
      headerMap[base] = f.key;
      f.aliases.forEach((a) => {
        headerMap[normalizeHeader(a)] = f.key;
      });
    });

    const cols: { header: string; field: CandidateFieldKey }[] = [];
    const seen = new Set<CandidateFieldKey>();

    (selectedSpreadsheetTemplate.fields ?? []).forEach((fieldLabel) => {
      const norm = normalizeHeader(fieldLabel);
      const key = headerMap[norm];
      if (!key || seen.has(key)) return;
      seen.add(key);
      cols.push({ header: fieldLabel, field: key });
    });

    return cols;
  }, [selectedSpreadsheetTemplate]);

  const filtered = useMemo(() => {
    return candidates.filter((c) => {
      const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
      const matchesSearch =
        !search.trim() || fullName.includes(search.toLowerCase());
      const matchesStage =
        stageFilter === "all" || c.stage === stageFilter;
      const matchesDest =
        destFilter === "all" || c.destination === destFilter;
      const latestSource = (c.sources ?? []).slice().sort((a, b) => {
        const aTime = a.at ?? "";
        const bTime = b.at ?? "";
        return aTime.localeCompare(bTime);
      })[(c.sources ?? []).length - 1];
      const sourceKind = latestSource?.kind ?? "manual";
      const matchesSource =
        sourceFilter === "all" || sourceFilter === sourceKind;
      return matchesSearch && matchesStage && matchesDest && matchesSource;
    });
  }, [candidates, search, stageFilter, destFilter, sourceFilter]);

  const columnWidths = useMemo(() => {
    const widths: Partial<Record<CandidateFieldKey, number>> = {};
    spreadsheetColumns.forEach((col) => {
      let maxLen = col.header.length;
      filtered.forEach((c) => {
        const raw = (c[col.field] ?? "") as string;
        const len = raw ? raw.length : 0;
        if (len > maxLen) maxLen = len;
      });
      // Map character count to a pixel width, clamped to a sensible range.
      const px = Math.min(360, Math.max(120, maxLen * 8));
      widths[col.field] = px;
    });
    return widths;
  }, [spreadsheetColumns, filtered]);

  const handleCellUpdate = async (candidateId: string, field: CandidateFieldKey, value: string) => {
    await updateCandidate(candidateId, {
      [field]: value,
    } as Partial<import("@/services/types").Candidate>);
  };

  const handleAddSpreadsheetRow = async () => {
    if (!selectedSpreadsheetTemplate) return;
    const defaultStage = pipelineStages[0]?.name ?? "New";
    const today = new Date().toISOString().slice(0, 10);

    const base: Omit<import("@/services/types").Candidate, "id"> = {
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
      stage: defaultStage,
      stageDate: today,
      daysInStage: 0,
      assignedStaff: "",
      avatar: "",
      totalFee: 0,
      amountPaid: 0,
      documents:
        selectedSpreadsheetTemplate.folders?.map((folder) => ({
          name: folder.name,
          status: "Not Uploaded" as const,
        })) ?? [],
      payments: [],
      stageHistory: [],
      notes: "",
      messages: [],
      courseId: undefined,
      sources: [
        {
          kind: "manual",
          at: new Date().toISOString(),
          columnTemplateId: selectedSpreadsheetTemplate.id,
        },
      ],
    };

    await createCandidate(base);
  };

  const handleAddCandidate = () => {
    setNewFormDialogOpen(true);
  };

  // Compute fillable fields for the selected template
  const selectedNewFormTemplate = useMemo(
    () =>
      newFormTemplateId && newFormTemplateId !== "__none__"
        ? templates.find((t) => t.id === newFormTemplateId) ?? null
        : null,
    [newFormTemplateId, templates]
  );

  const fillableTemplateFields = useMemo(() => {
    if (!selectedNewFormTemplate) return [];
    return selectedNewFormTemplate.fields
      .filter((label) => !READ_ONLY_LABELS.has(label.toLowerCase()))
      .map((label) => ({
        label,
        key: LABEL_TO_CANDIDATE_KEY[label.toLowerCase()] ?? null,
        inputType: inputTypeForLabel(label),
      }));
  }, [selectedNewFormTemplate]);

  const handleTemplateFormSubmit = useCallback(async () => {
    if (!selectedNewFormTemplate) return;
    setTemplateFormSubmitting(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const base: Omit<import("@/services/types").Candidate, "id"> = {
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
        stage: pipelineStages[0]?.name ?? "New",
        stageDate: today,
        daysInStage: 0,
        assignedStaff: "",
        avatar: "",
        totalFee: 0,
        amountPaid: 0,
        documents:
          selectedNewFormTemplate.folders?.map((folder) => ({
            name: folder.name,
            status: "Not Uploaded" as const,
          })) ?? [],
        payments: [],
        stageHistory: [],
        notes: "",
        messages: [],
        courseId: undefined,
        sources: [
          {
            kind: "form_submission" as const,
            at: new Date().toISOString(),
            columnTemplateId: selectedNewFormTemplate.id,
          },
        ],
      };

      // Map answers → candidate fields
      for (const field of fillableTemplateFields) {
        const value = (templateFormAnswers[field.label] ?? "").trim();
        if (!value || !field.key) continue;
        (base as Record<string, unknown>)[field.key] = value;
      }

      // Only create if at least one meaningful field is filled
      if (base.firstName || base.lastName || base.email || base.phone) {
        await createCandidate(base);
        toast({ title: "Candidate created", description: `${base.firstName} ${base.lastName}`.trim() || "New candidate added." });
      } else {
        toast({ title: "Missing info", description: "Please fill in at least a name, email, or phone.", variant: "destructive" });
        setTemplateFormSubmitting(false);
        return;
      }

      // Reset & close
      setNewFormDialogOpen(false);
      setNewFormTemplateId("__none__");
      setTemplateFormStep("pick");
      setTemplateFormAnswers({});
    } finally {
      setTemplateFormSubmitting(false);
    }
  }, [selectedNewFormTemplate, fillableTemplateFields, templateFormAnswers, createCandidate, pipelineStages]);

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

      const headerMap: Record<string, CandidateFieldKey> = {};
      CANDIDATE_IMPORT_FIELDS.forEach((f) => {
        const base = normalizeHeader(f.label);
        headerMap[base] = f.key;
        f.aliases.forEach((a) => {
          headerMap[normalizeHeader(a)] = f.key;
        });
      });
      const initial: CsvMapping = {};
      headers.forEach((h) => {
        const norm = normalizeHeader(h);
        initial[h] = headerMap[norm] ?? "skip";
      });
      setCsvMapping(initial);
    };
    reader.onerror = () => {
      setCsvError("Failed to read file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleCsvImport = async () => {
    if (!csvHeaders.length || !csvRows.length) {
      setCsvError("Please upload a CSV file first.");
      return;
    }
    const selectedTemplate =
      importTemplateId === "__none__"
        ? null
        : templates.find((t) => t.id === importTemplateId) ?? null;
    setCsvImporting(true);
    setCsvError(null);
    try {
      const activeMappings = csvHeaders
        .map<[string, CandidateFieldKey | "skip"]>((h) => [h, csvMapping[h] ?? "skip"])
        .filter(([, fieldKey]) => fieldKey !== "skip") as [string, CandidateFieldKey][];

      if (activeMappings.length === 0) {
        setCsvError("No columns are mapped. Select at least one field to import.");
        setCsvImporting(false);
        return;
      }

      for (const row of csvRows) {
        const candidateBase: Omit<import("@/services/types").Candidate, "id"> = {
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
          stage: "New",
          stageDate: new Date().toISOString().slice(0, 10),
          daysInStage: 0,
          assignedStaff: "",
          avatar: "",
          totalFee: 0,
          amountPaid: 0,
          documents:
            selectedTemplate?.folders?.map((folder) => ({
              name: folder.name,
              status: "Not Uploaded" as const,
            })) ?? [],
          payments: [],
          stageHistory: [],
          notes: "",
          messages: [],
          courseId: undefined,
          sources: [
            {
              kind: "candidates_csv",
              at: new Date().toISOString(),
              columnTemplateId: selectedTemplate?.id,
            },
          ],
        };

        activeMappings.forEach(([header, fieldKey]) => {
          const colIndex = csvHeaders.indexOf(header);
          if (colIndex === -1) return;
          const raw = row[colIndex] ?? "";
          const value = raw.trim();
          if (!value) return;
          (candidateBase as any)[fieldKey] = value;
        });

        if (
          candidateBase.firstName.trim() ||
          candidateBase.lastName.trim() ||
          candidateBase.email.trim() ||
          candidateBase.phone.trim()
        ) {
          // eslint-disable-next-line no-await-in-loop
          await createCandidate(candidateBase);
        }
      }
      setCsvImporting(false);
      setImportOpen(false);
      setCsvHeaders([]);
      setCsvRows([]);
      setCsvMapping({});
      setCsvFileName("");
      setImportTemplateId("__none__");
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : "Failed to import CSV.");
      setCsvImporting(false);
    }
  };

  if (error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{candidatePlural}</h1>
        <p className="text-destructive">{error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{candidatePlural}</h1>
          <p className="text-muted-foreground text-sm">
            {isLoading ? "…" : `${candidates.length} total`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => {
              const headers = [
                "First name",
                "Last name",
                "Email",
                "Phone",
                "Destination",
                "Stage",
              ];
              const rows = candidates.map((c) => [
                c.firstName,
                c.lastName,
                c.email,
                c.phone,
                c.destination,
                c.stage,
              ]);
              const csv = [headers, ...rows]
                .map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
                .join("\n");
              const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "candidates.csv";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="gradient-gold text-primary-foreground shadow-gold gap-2">
                <UserPlus className="h-4 w-4" /> Add {terminology?.candidate ?? "Candidate"}
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Add via</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setNewFormTemplateId("__none__");
                  setNewFormDialogOpen(true);
                }}
              >
                Template-backed form
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setImportOpen(true)}>
                CSV import
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={`Search ${candidatePlural.toLowerCase()}…`}
            className="pl-9 bg-card border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-full sm:w-[180px] bg-card border-border">
            <SelectValue placeholder="All stages" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {stageNames.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={destFilter} onValueChange={setDestFilter}>
          <SelectTrigger className="w-full sm:w-[180px] bg-card border-border">
            <SelectValue placeholder="All destinations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All destinations</SelectItem>
            {destinations.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="w-full sm:w-[220px] justify-between bg-card border-border"
            >
              {viewMode === "spreadsheet" && selectedSpreadsheetTemplate
                ? `Spreadsheet · ${selectedSpreadsheetTemplate.name}`
                : "Spreadsheet"}
              <ChevronDown className="h-4 w-4 ml-2" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>View mode</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => {
                setViewMode("cards");
                setSpreadsheetTemplateId(null);
              }}
            >
              Card view (default)
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Spreadsheet templets</DropdownMenuLabel>
            {templates.length === 0 ? (
              <DropdownMenuItem disabled>No templets yet</DropdownMenuItem>
            ) : (
              templates.map((t) => (
                <DropdownMenuItem
                  key={t.id}
                  onClick={() => {
                    setViewMode("spreadsheet");
                    setSpreadsheetTemplateId(t.id);
                  }}
                >
                  {t.name}
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-3 w-12" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted-foreground mb-4">
              {candidates.length === 0
                ? `No ${candidatePlural.toLowerCase()} yet.`
                : "No candidates match your filters."}
            </p>
            {candidates.length === 0 && (
              <Button
                className="gradient-gold text-primary-foreground shadow-gold gap-2"
                onClick={handleAddCandidate}
              >
                <UserPlus className="h-4 w-4" /> Add your first {terminology?.candidate ?? "candidate"}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === "spreadsheet" ? (
        <TooltipProvider delayDuration={200}>
          <div className="rounded-[var(--radius)] border border-border bg-card shadow-card overflow-hidden">
            {!selectedSpreadsheetTemplate ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Choose a templet from the Spreadsheet menu above to view candidates in a spreadsheet.
              </div>
            ) : spreadsheetColumns.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                This templet has no fields that map to candidate details yet. Add fields like &quot;First name&quot;, &quot;Email&quot;, or &quot;Destination&quot; to the templet to see them here.
              </div>
            ) : (
              <div className="overflow-auto">
                <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
                  <p className="text-xs text-muted-foreground truncate">
                    Spreadsheet templet: <span className="font-medium">{selectedSpreadsheetTemplate.name}</span>
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-2 h-8 px-3"
                    onClick={handleAddSpreadsheetRow}
                  >
                    <UserPlus className="h-3 w-3" />
                    <span className="text-xs">Add row manually</span>
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-muted/30">
                      <TableHead className="text-muted-foreground font-medium rounded-tl-[var(--radius)] min-w-[180px]">
                        Candidate
                      </TableHead>
                      {spreadsheetColumns.map((col) => (
                        <TableHead
                          key={col.field}
                          className="text-muted-foreground font-medium"
                          style={{
                            minWidth: columnWidths[col.field] ?? 200,
                          }}
                        >
                          {col.header}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((c) => {
                      const initialsSource = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim();
                      const parts = initialsSource.split(" ").filter(Boolean);
                      const firstInitial = parts[0]?.[0]?.toUpperCase() ?? "";
                      const secondInitial = parts[1]?.[0]?.toUpperCase() ?? "";
                      const fallbackInitials = (c.id ?? "").slice(0, 2).toUpperCase() || "??";
                      const initials =
                        (firstInitial + secondInitial).trim() ||
                        firstInitial ||
                        fallbackInitials;

                      return (
                        <TableRow key={c.id} className="border-border hover:bg-muted/30">
                          <TableCell className="text-sm font-medium min-w-[180px]">
                            <div className="flex items-center gap-2">
                              <div className="relative shrink-0 group">
                                <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-[11px] font-bold text-gold shrink-0 overflow-hidden">
                                  {c.avatar ? (
                                    <img
                                      src={c.avatar}
                                      alt={`${c.firstName} ${c.lastName}`}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span>{initials}</span>
                                  )}
                                </div>
                                {c.avatar && (
                                  <div className="pointer-events-none absolute z-20 left-1/2 -translate-x-1/2 -top-2 -translate-y-full opacity-0 group-hover:opacity-100 transition-opacity">
                                    <div className="w-20 h-20 rounded-lg border border-border bg-background shadow-lg overflow-hidden">
                                      <img
                                        src={c.avatar}
                                        alt={`${c.firstName} ${c.lastName}`}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                className="text-primary hover:underline text-sm truncate"
                                onClick={() => navigate(`/candidates/${c.id}`)}
                              >
                                {c.firstName} {c.lastName}
                              </button>
                            </div>
                          </TableCell>
                          {spreadsheetColumns.map((col) => {
                          const cellKey = `${c.id}.${col.field}`;
                          const current = (c[col.field] ?? "") as string;
                          const draft = editDrafts[cellKey];
                          const value = draft !== undefined ? draft : current;
                          const isActive = activeCell === cellKey;
                          const baseWidth = columnWidths[col.field] ?? 200;
                          const expandedWidth = Math.min(800, Math.max(baseWidth, (value?.length ?? 0) * 10));

                            return (
                            <TableCell
                              key={col.field}
                              className="text-sm"
                              style={{
                                minWidth: isActive ? expandedWidth : baseWidth,
                                width: isActive ? expandedWidth : undefined,
                              }}
                            >
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Input
                                    value={value}
                                    onChange={(e) =>
                                      setEditDrafts((prev) => ({
                                        ...prev,
                                        [cellKey]: e.target.value,
                                      }))
                                    }
                                    onFocus={() => setActiveCell(cellKey)}
                                    onKeyDown={async (e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        const next = editDrafts[cellKey];
                                        if (next !== undefined && next !== current) {
                                          await handleCellUpdate(c.id, col.field, next);
                                        }
                                        setEditDrafts((prev) => {
                                          const copy = { ...prev };
                                          delete copy[cellKey];
                                          return copy;
                                        });
                                        setActiveCell(null);
                                        (e.currentTarget as HTMLInputElement).blur();
                                      }
                                    }}
                                    onBlur={async () => {
                                      const next = editDrafts[cellKey];
                                      if (next !== undefined && next !== current) {
                                        await handleCellUpdate(c.id, col.field, next);
                                      }
                                      setEditDrafts((prev) => {
                                        const copy = { ...prev };
                                        delete copy[cellKey];
                                        return copy;
                                      });
                                      setActiveCell((prev) => (prev === cellKey ? null : prev));
                                    }}
                                    className={cn(
                                      "w-full rounded-[var(--radius)] bg-background border-border text-xs transition-all",
                                      isActive ? "h-10 px-3 text-[11px]" : "h-8 px-2 text-[11px]"
                                    )}
                                    style={{
                                      minHeight: isActive ? "2.5rem" : "2rem",
                                    }}
                                  />
                                </TooltipTrigger>
                                {value && (
                                  <TooltipContent className="max-w-xs text-xs">
                                    <span className="break-words">{value}</span>
                                  </TooltipContent>
                                )}
                              </Tooltip>
                            </TableCell>
                            );
                          })}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </TooltipProvider>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((c) => {
            const stageColour = stageColourMap[c.stage];
            const latestSource = (c.sources ?? []).slice().sort((a, b) => {
              const aTime = a.at ?? "";
              const bTime = b.at ?? "";
              return aTime.localeCompare(bTime);
            })[(c.sources ?? []).length - 1];
            const initialsSource = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim();
            const parts = initialsSource.split(" ").filter(Boolean);
            const firstInitial = parts[0]?.[0]?.toUpperCase() ?? "";
            const secondInitial = parts[1]?.[0]?.toUpperCase() ?? "";
            const fallbackInitials = (c.id ?? "").slice(0, 2).toUpperCase() || "??";
            const initials =
              (firstInitial + secondInitial).trim() ||
              firstInitial ||
              fallbackInitials;

            return (
              <Card
                key={c.id}
                className="bg-card border-border shadow-card hover:border-primary/30 transition-all cursor-pointer"
                onClick={() => navigate(`/candidates/${c.id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                  <div className="relative shrink-0 group">
                    <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-sm font-bold text-gold shrink-0 overflow-hidden">
                      {c.avatar ? (
                        <img
                          src={c.avatar}
                          alt={`${c.firstName} ${c.lastName}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </div>
                    {c.avatar && (
                      <div className="pointer-events-none absolute z-20 left-1/2 -translate-x-1/2 -top-2 -translate-y-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-24 h-24 rounded-lg border border-border bg-background shadow-lg overflow-hidden">
                          <img
                            src={c.avatar}
                            alt={`${c.firstName} ${c.lastName}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">
                      {c.firstName} {c.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 shrink-0" /> {c.destination || "—"}
                    </p>
                    {latestSource && (
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {latestSource.kind === "candidates_csv"
                          ? "Source: Candidates CSV import"
                          : latestSource.kind === "form_submission"
                          ? "Source: Template submission"
                          : "Source: Manual"}
                      </p>
                    )}
                  </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      className={cn(
                        "text-white text-[10px] px-2 py-0.5 border-0 shrink-0",
                        !stageColour && "bg-muted"
                      )}
                      style={stageColour ? { backgroundColor: stageColour } : undefined}
                    >
                      {c.stage}
                    </Badge>
                    <span
                      className={cn(
                        "text-xs flex items-center gap-1 shrink-0",
                        c.daysInStage > 14 ? "text-destructive" : "text-muted-foreground"
                      )}
                    >
                      <Clock className="h-3 w-3" /> {c.daysInStage}d
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          setImportOpen(open);
          if (!open) {
            setCsvHeaders([]);
            setCsvRows([]);
            setCsvMapping({});
            setCsvError(null);
            setCsvFileName("");
            setImportTemplateId("__none__");
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-[var(--radius)] border-border bg-card">
          <DialogHeader>
            <DialogTitle>Import Candidates CSV</DialogTitle>
            <DialogDescription>
              Upload a CSV file, then map its columns to candidate fields. Each row will become a new candidate.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Step 1 · Choose file</p>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  id="candidates-csv-input"
                  onChange={handleCsvFileChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[var(--radius)] gap-2 h-9 px-3 border-border text-xs"
                  onClick={() => document.getElementById("candidates-csv-input")?.click()}
                  disabled={csvImporting}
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
              <p className="text-xs text-muted-foreground">
                Optional · Attach templet to create document placeholders
              </p>
              <Select
                value={importTemplateId}
                onValueChange={setImportTemplateId}
              >
                <SelectTrigger className="h-9 w-full sm:w-80 text-xs rounded-[var(--radius)] border-border bg-background">
                  <SelectValue placeholder="No templet attached" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No templet</SelectItem>
                  {templates.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                When a templet is selected, each imported candidate gets document placeholders for that templet&apos;s folders so they appear in the Documents module.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Step 2 · Map columns to candidate fields</p>
              {csvHeaders.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  After selecting a file, its header row will appear here for mapping.
                </p>
              ) : (
                <div className="border border-border rounded-[var(--radius)] overflow-hidden bg-background/40">
                  <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-px bg-border text-[11px] font-medium text-muted-foreground">
                    <div className="bg-muted/40 px-3 py-2">CSV column</div>
                    <div className="bg-muted/40 px-3 py-2">Map to field</div>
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
                                {CANDIDATE_IMPORT_FIELDS.map((f) => (
                                  <SelectItem key={f.key} value={f.key}>
                                    {f.label}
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
                onClick={() => setImportOpen(false)}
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
                  "Importing…"
                ) : (
                  "Import candidates"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={newFormDialogOpen}
        onOpenChange={(open) => {
          setNewFormDialogOpen(open);
          if (!open) {
            setNewFormTemplateId("__none__");
            setTemplateFormStep("pick");
            setTemplateFormAnswers({});
          }
        }}
      >
        <DialogContent className={cn(
          "rounded-[var(--radius)] border-border bg-card",
          templateFormStep === "fill" ? "max-w-2xl max-h-[90vh] overflow-y-auto" : "max-w-md"
        )}>
          {templateFormStep === "pick" ? (
            <>
              <DialogHeader>
                <DialogTitle>Add {terminology?.candidate ?? "Candidate"} via Template</DialogTitle>
                <DialogDescription>
                  Choose a template to open its fields as a fillable form.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 mt-2">
                {templates.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No templates created yet. Go to <button type="button" className="underline text-gold" onClick={() => { setNewFormDialogOpen(false); navigate("/templates"); }}>Templates</button> to create one.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {templates.map((t) => {
                      const fillable = t.fields.filter((l) => !READ_ONLY_LABELS.has(l.toLowerCase()));
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className={cn(
                            "w-full text-left rounded-lg border p-3 transition-all hover:border-gold/60 hover:bg-gold/5",
                            newFormTemplateId === t.id ? "border-gold bg-gold/10" : "border-border bg-background"
                          )}
                          onClick={() => setNewFormTemplateId(t.id)}
                        >
                          <p className="text-sm font-medium">{t.name}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {fillable.length} fillable field{fillable.length !== 1 ? "s" : ""}
                            {t.folders.length > 0 && ` · ${t.folders.length} folder${t.folders.length !== 1 ? "s" : ""}`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-border mt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setNewFormDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="gradient-gold text-primary-foreground shadow-gold"
                  disabled={!selectedNewFormTemplate}
                  onClick={() => {
                    setTemplateFormAnswers({});
                    setTemplateFormStep("fill");
                  }}
                >
                  Continue
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{selectedNewFormTemplate?.name ?? "Fill Template"}</DialogTitle>
                <DialogDescription>
                  Fill in the details below to create a new {(terminology?.candidate ?? "candidate").toLowerCase()}.
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => { e.preventDefault(); handleTemplateFormSubmit(); }}
                className="space-y-4 mt-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fillableTemplateFields.map((field) => (
                    <div key={field.label} className="space-y-1.5">
                      <Label className="text-xs font-medium">
                        {field.label}
                        {!field.key && (
                          <span className="ml-1 text-[10px] text-muted-foreground">(custom)</span>
                        )}
                      </Label>
                      {field.label.toLowerCase() === "notes" || field.label.toLowerCase() === "address" ? (
                        <textarea
                          value={templateFormAnswers[field.label] ?? ""}
                          onChange={(e) =>
                            setTemplateFormAnswers((prev) => ({ ...prev, [field.label]: e.target.value }))
                          }
                          placeholder={field.label}
                          rows={2}
                          className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                        />
                      ) : (
                        <Input
                          type={field.inputType}
                          value={templateFormAnswers[field.label] ?? ""}
                          onChange={(e) =>
                            setTemplateFormAnswers((prev) => ({ ...prev, [field.label]: e.target.value }))
                          }
                          placeholder={field.label}
                          className="h-9 text-sm bg-background border-border"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {fillableTemplateFields.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    This template has no fillable fields.
                  </p>
                )}

                <div className="flex justify-between gap-2 pt-3 border-t border-border">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setTemplateFormStep("pick")}
                  >
                    ← Back
                  </Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewFormDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="gradient-gold text-primary-foreground shadow-gold"
                      disabled={templateFormSubmitting || fillableTemplateFields.length === 0}
                    >
                      {templateFormSubmitting ? (
                        <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> Creating…</>
                      ) : (
                        `Create ${terminology?.candidate ?? "Candidate"}`
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
