import { useParams, useNavigate } from "react-router-dom";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  FileText,
  DollarSign,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Upload,
  XCircle,
  Camera,
  Globe,
  Send,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/use-toast";
import type { Payment, Expense, ExpenseCategory } from "@/services/types";

const PAYMENT_METHODS = ["EFT / Bank Transfer", "Cash", "Capitec Pay", "FNB", "Nedbank", "EcoCash", "Mukuru", "WorldRemit", "Other"];
const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "mfa", label: "MFA Attestation" },
  { value: "clinic", label: "Medical / Clinic" },
  { value: "zimsec", label: "ZIMSEC" },
  { value: "transport", label: "Transport" },
  { value: "accommodation", label: "Accommodation" },
  { value: "visa", label: "Visa Fees" },
  { value: "other", label: "Other" },
];

const docStatusIcon: Record<string, typeof CheckCircle2> = {
  Verified: CheckCircle2,
  Uploaded: Upload,
  "Not Uploaded": XCircle,
  Expired: AlertCircle,
};

const docStatusColor: Record<string, string> = {
  Verified: "text-success",
  Uploaded: "text-info",
  "Not Uploaded": "text-muted-foreground",
  Expired: "text-destructive",
};

function InfoRow({
  label,
  value,
  icon: Icon,
  href,
}: {
  label: string;
  value?: string | null;
  icon?: typeof Phone;
  href?: string;
}) {
  const displayValue = value || "—";
  const isLink = Boolean(href && value);

  return (
    <div className="flex items-start gap-2">
      {Icon && (
        <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      )}
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        {isLink ? (
          <a
            href={href}
            className="text-foreground underline underline-offset-2 hover:text-gold transition-colors break-all"
            target={href?.startsWith("http") ? "_blank" : undefined}
            rel={href?.startsWith("http") ? "noreferrer" : undefined}
          >
            {displayValue}
          </a>
        ) : (
          <p className="text-foreground break-all">{displayValue}</p>
        )}
      </div>
    </div>
  );
}

export default function CandidateProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { organisation } = useAuth();
  const { candidates, isLoading, error, refetch, updateCandidate } = useData();

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [isMovingStage, setIsMovingStage] = useState(false);

  // Payment modal state
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("EFT / Bank Transfer");
  const [payReference, setPayReference] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Expense modal state
  const [showExpModal, setShowExpModal] = useState(false);
  const [expDescription, setExpDescription] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("other");
  const [expReference, setExpReference] = useState("");
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));

  const candidate = useMemo(
    () => candidates.find((c) => c.id === id),
    [candidates, id]
  );

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !candidate) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const result = reader.result;
      if (typeof result === "string") {
        await updateCandidate(candidate.id, { avatar: result });
      }
    };
    reader.readAsDataURL(file);

    // Allow selecting the same file again if needed
    event.target.value = "";
  };

  const pipelineStages = organisation?.settings?.pipelineStages ?? [];
  const stageOrder = useMemo(
    () => [...pipelineStages].sort((a, b) => a.order - b.order),
    [pipelineStages]
  );
  const currentStageIndex = useMemo(
    () => stageOrder.findIndex((s) => s.name === candidate?.stage),
    [stageOrder, candidate?.stage]
  );

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-destructive">{error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  if (isLoading || !candidate) {
    if (!id) {
      return (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">No candidate selected.</p>
        </div>
      );
    }
    if (!candidate && !isLoading) {
      return (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Candidate not found.</p>
          <Button variant="ghost" onClick={() => navigate("/candidates")}>
            Back to list
          </Button>
        </div>
      );
    }
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const c = candidate;
  const balance = (c.totalFee ?? 0) - (c.amountPaid ?? 0);
  const phoneHref = c.phone
    ? `tel:${c.phone.replace(/\s+/g, "")}`
    : undefined;
  const emailHref = c.email ? `mailto:${c.email}` : undefined;
  const whatsappNumber = c.whatsapp?.replace(/[^\d]/g, "");
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}`
    : undefined;
  const mapsHref = c.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        c.address
      )}`
    : undefined;
  const emergencyPhoneHref = c.emergencyPhone
    ? `tel:${c.emergencyPhone.replace(/\s+/g, "")}`
    : undefined;

  const handleMoveToNextStage = async () => {
    if (isMovingStage) return;
    setIsMovingStage(true);
    if (!stageOrder.length) {
      toast({
        title: "No pipeline configured",
        description: "Add pipeline stages in settings first.",
      });
      setIsMovingStage(false);
      return;
    }

    const currentIndex = stageOrder.findIndex((s) => s.name === c.stage);
    if (currentIndex === -1 || currentIndex >= stageOrder.length - 1) {
      toast({
        title: "Already at final stage",
        description: "There is no next stage configured.",
      });
      setIsMovingStage(false);
      return;
    }

    const nextStage = stageOrder[currentIndex + 1];
    const today = new Date().toISOString().slice(0, 10);

    const history = [...(c.stageHistory ?? [])];
    if (history.length > 0) {
      const lastIndex = history.length - 1;
      if (!history[lastIndex].exitDate) {
        history[lastIndex] = {
          ...history[lastIndex],
          exitDate: today,
        };
      }
    }
    history.push({
      stage: nextStage.name,
      enteredDate: today,
      notes: "",
    });

    try {
      await updateCandidate(c.id, {
        stage: nextStage.name,
        stageDate: today,
        daysInStage: 0,
        stageHistory: history,
      });

      toast({
        title: "Stage updated",
        description: `Moved to ${nextStage.name}.`,
      });
    } finally {
      setIsMovingStage(false);
    }
  };

  const handleDocumentUpload = async (index: number) => {
    const docs = [...(c.documents ?? [])];
    const doc = docs[index];
    if (!doc) return;

    const link = window.prompt(
      "Paste a link to the uploaded document (optional):",
      doc.url ?? ""
    );
    const today = new Date().toISOString().slice(0, 10);

    docs[index] = {
      ...doc,
      status: "Uploaded",
      uploadDate: today,
      url: link || doc.url,
    };

    await updateCandidate(c.id, { documents: docs });

    toast({
      title: "Document updated",
      description: `${doc.name} marked as uploaded.`,
    });
  };

  const openPaymentModal = () => {
    setPayAmount("");
    setPayMethod("EFT / Bank Transfer");
    setPayReference("");
    setPayDate(new Date().toISOString().slice(0, 10));
    setShowPayModal(true);
  };

  const handleRecordPayment = async () => {
    const amount = parseFloat(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;

    const newPayment: Payment = {
      id: `p-${Date.now()}`,
      candidateId: c.id,
      date: payDate,
      amount,
      method: payMethod,
      reference: payReference || `PAY-${Date.now().toString(36).toUpperCase()}`,
      currency: "ZAR",
    };

    await updateCandidate(c.id, {
      payments: [...(c.payments ?? []), newPayment],
      amountPaid: (c.amountPaid ?? 0) + amount,
    });

    setShowPayModal(false);
    toast({
      title: "Payment recorded",
      description: `Received R${amount.toLocaleString()}.`,
    });
  };

  const openExpenseModal = () => {
    setExpDescription("");
    setExpAmount("");
    setExpCategory("other");
    setExpReference("");
    setExpDate(new Date().toISOString().slice(0, 10));
    setShowExpModal(true);
  };

  const handleRecordExpense = async () => {
    const amount = parseFloat(expAmount);
    if (!expDescription || !Number.isFinite(amount) || amount <= 0) return;

    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      candidateId: c.id,
      description: expDescription,
      amount,
      category: expCategory,
      date: expDate,
      reference: expReference || undefined,
      currency: "ZAR",
    };

    await updateCandidate(c.id, {
      expenses: [...(c.expenses ?? []), newExpense],
    });

    setShowExpModal(false);
    toast({
      title: "Expense recorded",
      description: `R${amount.toLocaleString()} — ${expDescription}`,
    });
  };

  const handleGenerateReceipt = () => {
    if (!c.payments || c.payments.length === 0) {
      toast({
        title: "No payments yet",
        description: "Record at least one payment before generating a receipt.",
      });
      return;
    }

    const latest = c.payments[c.payments.length - 1];
    const win = window.open("", "_blank");
    if (!win) return;

    const html = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Payment receipt</title>
    <style>
      body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 24px; color: #0f172a; }
      .card { max-width: 480px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; }
      h1 { font-size: 20px; margin-bottom: 12px; }
      p { margin: 4px 0; font-size: 14px; }
      .label { font-weight: 600; }
      .amount { font-size: 24px; font-weight: 700; margin: 12px 0; }
      .muted { color: #64748b; font-size: 12px; margin-top: 16px; }
      button { margin-top: 16px; padding: 8px 14px; border-radius: 999px; border: 1px solid #e2e8f0; background: #f1f5f9; cursor: pointer; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Payment receipt</h1>
      <p><span class="label">Candidate:</span> ${c.firstName} ${c.lastName}</p>
      <p><span class="label">Date:</span> ${latest.date}</p>
      <p class="amount">R${latest.amount.toLocaleString()} ${latest.currency}</p>
      <p><span class="label">Method:</span> ${latest.method}</p>
      <p><span class="label">Reference:</span> ${latest.reference}</p>
      <p class="muted">This is a simple generated receipt from LunexOS mock data. Not a tax invoice.</p>
      <button onclick="window.print()">Print receipt</button>
    </div>
  </body>
  </html>
    `;

    win.document.write(html);
    win.document.close();
    win.focus();
  };

  const handleSendMessage = async () => {
    const content =
      window.prompt("Type a quick note or message to log:", "") ?? "";
    if (!content.trim()) return;

    const preferredType = c.whatsapp
      ? "whatsapp"
      : c.email
      ? "email"
      : "note";

    const messages = [...(c.messages ?? [])];
    messages.push({
      id: `m${Date.now()}`,
      candidateId: c.id,
      type: preferredType,
      direction: "sent",
      content: content.trim(),
      date: new Date().toISOString(),
      status: "delivered",
    });

    await updateCandidate(c.id, { messages });

    toast({
      title: "Message logged",
      description: "Your note has been added to the comms history.",
    });
  };
  const stageColour = stageOrder.find((s) => s.name === c.stage)?.colour;
  const initialsSource = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim();
  const nameParts = initialsSource.split(" ").filter(Boolean);
  const firstInitial = nameParts[0]?.[0]?.toUpperCase() ?? "";
  const secondInitial = nameParts[1]?.[0]?.toUpperCase() ?? "";
  const fallbackInitials = (c.id ?? "").slice(0, 2).toUpperCase() || "??";
  const initials =
    (firstInitial + secondInitial).trim() || firstInitial || fallbackInitials;
  const latestSource = (c.sources ?? []).slice().sort((a, b) => {
    const aTime = a.at ?? "";
    const bTime = b.at ?? "";
    return aTime.localeCompare(bTime);
  })[(c.sources ?? []).length - 1];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/candidates")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold truncate">
            {c.firstName} {c.lastName}
          </h1>
          <p className="text-sm text-muted-foreground">
            {c.destination ?? "—"} · {c.jobCategory ?? "—"}
          </p>
          {latestSource && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {latestSource.kind === "candidates_csv"
                ? "Created via Candidates CSV import"
                : latestSource.kind === "form_submission"
                ? "Created or updated via template submission"
                : "Created manually"}
            </p>
          )}
        </div>
        <Badge
          className="text-white border-0 shrink-0"
          style={stageColour ? { backgroundColor: stageColour } : undefined}
        >
          {c.stage}
        </Badge>
      </div>

      <Tabs defaultValue="personal" className="space-y-4">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="comms">Comms</TabsTrigger>
          <TabsTrigger value="portal">Portal</TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Personal details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0 group">
                    <button
                      type="button"
                      onClick={handleAvatarClick}
                      className="relative w-16 h-16 rounded-full bg-accent flex items-center justify-center text-xl font-bold text-gold overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      {c.avatar ? (
                        <img
                          src={c.avatar}
                          alt={`${c.firstName} ${c.lastName}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{initials}</span>
                      )}
                      <span className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 text-[10px] text-foreground transition-opacity">
                        <Camera className="h-3 w-3" />
                        <span>Add photo</span>
                      </span>
                    </button>
                    {c.avatar && (
                      <div className="pointer-events-none absolute z-20 left-1/2 -translate-x-1/2 -top-2 -translate-y-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-32 h-32 rounded-lg border border-border bg-background shadow-lg overflow-hidden">
                          <img
                            src={c.avatar}
                            alt={`${c.firstName} ${c.lastName}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                  </div>
                  <div>
                    <p className="font-medium text-lg">
                      {c.firstName} {c.lastName}
                    </p>
                    <p className="text-muted-foreground">{c.nationality}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <InfoRow label="Date of birth" value={c.dateOfBirth} />
                  <InfoRow label="ID number" value={c.idNumber} />
                  <InfoRow label="Passport" value={c.passportNumber} />
                  <InfoRow label="Passport expiry" value={c.passportExpiry} />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Contact information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow
                  icon={Phone}
                  label="Phone"
                  value={c.phone}
                  href={phoneHref}
                />
                <InfoRow
                  icon={Mail}
                  label="Email"
                  value={c.email}
                  href={emailHref}
                />
                <InfoRow
                  icon={MessageSquare}
                  label="WhatsApp"
                  value={c.whatsapp}
                  href={whatsappHref}
                />
                <InfoRow
                  icon={MapPin}
                  label="Address"
                  value={c.address}
                  href={mapsHref}
                />
                <div className="pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-1">
                    Emergency contact
                  </p>
                  {c.emergencyContact || c.emergencyPhone ? (
                    <p className="flex flex-wrap gap-1 text-foreground">
                      {c.emergencyContact && (
                        <span>{c.emergencyContact}</span>
                      )}
                      {c.emergencyContact && c.emergencyPhone && (
                        <span>·</span>
                      )}
                      {c.emergencyPhone && emergencyPhoneHref ? (
                        <a
                          href={emergencyPhoneHref}
                          className="underline underline-offset-2 hover:text-gold transition-colors break-all"
                        >
                          {c.emergencyPhone}
                        </a>
                      ) : (
                        c.emergencyPhone && <span>{c.emergencyPhone}</span>
                      )}
                    </p>
                  ) : (
                    <p className="text-foreground">—</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="pipeline">
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <div className="flex items-center gap-1 mb-6 overflow-x-auto pb-2">
                {stageOrder.map((stage, i) => {
                  const isActive = stage.name === c.stage;
                  const isPast =
                    currentStageIndex >= 0 && i < currentStageIndex;
                  const isDeployed = c.stage === "Deployed";
                  return (
                    <div key={stage.name} className="flex items-center shrink-0">
                      <div
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap",
                          isActive && "text-white",
                          (isPast || isDeployed) &&
                            !isActive &&
                            "bg-success/20 text-success",
                          !isActive && !(isPast || isDeployed) &&
                            "bg-accent text-muted-foreground"
                        )}
                        style={
                          isActive && stage.colour
                            ? { backgroundColor: stage.colour }
                            : undefined
                        }
                      >
                        {(isPast || isDeployed) && !isActive && (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {stage.name}
                      </div>
                      {i < stageOrder.length - 1 && (
                        <div className="w-4 h-px bg-border mx-1" />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-3 rounded-lg bg-accent">
                  <p className="text-xs text-muted-foreground">Current stage</p>
                  <p className="font-medium">{c.stage}</p>
                </div>
                <div className="p-3 rounded-lg bg-accent">
                  <p className="text-xs text-muted-foreground">Entered</p>
                  <p className="font-medium">{c.stageDate}</p>
                </div>
                <div className="p-3 rounded-lg bg-accent">
                  <p className="text-xs text-muted-foreground">Days in stage</p>
                  <p
                    className={cn(
                      "font-medium",
                      c.daysInStage > 14 && "text-destructive"
                    )}
                  >
                    {c.daysInStage}
                  </p>
                </div>
              </div>
              <Button
                className="gradient-gold text-primary-foreground shadow-gold mb-6"
                size="sm"
                type="button"
                onClick={handleMoveToNextStage}
                disabled={isMovingStage}
              >
                {isMovingStage ? "Moving…" : "Move to next stage"}
              </Button>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">
                  Stage history
                </h3>
                <div className="space-y-2">
                  {(c.stageHistory ?? []).map((h, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 text-sm p-2 rounded-lg bg-accent/50"
                    >
                      <div className="mt-0.5 w-2 h-2 rounded-full bg-muted shrink-0" />
                      <div>
                        <p className="font-medium">{h.stage}</p>
                        <p className="text-xs text-muted-foreground">
                          {h.enteredDate}
                          {h.exitDate ? ` → ${h.exitDate}` : " (current)"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {h.notes}
                        </p>
                      </div>
                    </div>
                  ))}
                  {(c.stageHistory ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No stage history yet.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <div className="space-y-2">
                {(c.documents ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No documents listed.
                  </p>
                ) : (
                  (c.documents ?? []).map((doc, i) => {
                    const Icon = docStatusIcon[doc.status] ?? FileText;
                    const color = docStatusColor[doc.status] ?? "";
                    const daysUntilExpiry = doc.expiryDate
                      ? Math.ceil(
                          (new Date(doc.expiryDate).getTime() - Date.now()) /
                            (1000 * 60 * 60 * 24)
                        )
                      : null;
                    const isExpiringSoon =
                      daysUntilExpiry !== null && daysUntilExpiry <= 60;
                    return (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 rounded-lg bg-accent/50 hover:bg-accent transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={cn("h-4 w-4", color)} />
                          <div>
                            <p className="text-sm font-medium">{doc.name}</p>
                            {doc.expiryDate && (
                              <p
                                className={cn(
                                  "text-xs",
                                  isExpiringSoon
                                    ? "text-destructive"
                                    : "text-muted-foreground"
                                )}
                              >
                                Expires: {doc.expiryDate}{" "}
                                {isExpiringSoon &&
                                  daysUntilExpiry !== null &&
                                  `(${daysUntilExpiry}d)`}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] border-current",
                              color
                            )}
                          >
                            {doc.status}
                          </Badge>
                          {doc.status !== "Verified" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs border-border"
                              type="button"
                              onClick={() => handleDocumentUpload(i)}
                            >
                              Upload
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financials">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">Total fee</p>
                  <p className="text-xl font-bold">
                    R{(c.totalFee ?? 0).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">Paid</p>
                  <p className="text-xl font-bold text-success">
                    R{(c.amountPaid ?? 0).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">Balance</p>
                  <p
                    className={cn(
                      "text-xl font-bold",
                      balance > 0 ? "text-destructive" : "text-success"
                    )}
                  >
                    R{balance.toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            </div>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Payment history
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(c.payments ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No payments recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(c.payments ?? []).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-accent/50 text-sm"
                      >
                        <div>
                          <p className="font-medium">
                            R{p.amount.toLocaleString()}{" "}
                            <span className="text-muted-foreground font-normal">
                              via {p.method}
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {p.date} · Ref: {p.reference}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 mt-4">
                  <Button
                    className="gradient-gold text-primary-foreground shadow-gold"
                    size="sm"
                    type="button"
                    onClick={openPaymentModal}
                  >
                    Record payment
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-border"
                    type="button"
                    onClick={openExpenseModal}
                  >
                    Record expense
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-border"
                    type="button"
                    onClick={handleGenerateReceipt}
                  >
                    Generate receipt
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="comms">
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              {(c.messages ?? []).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No messages yet.</p>
                </div>
              ) : (
                <div className="space-y-3 mb-4">
                  {(c.messages ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "flex",
                        m.direction === "sent"
                          ? "justify-end"
                          : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[70%] p-3 rounded-lg text-sm",
                          m.direction === "sent"
                            ? "bg-gold/20 text-foreground"
                            : "bg-accent text-foreground"
                        )}
                      >
                        <p>{m.content}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {m.date} · {m.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Button
                className="gradient-gold text-primary-foreground shadow-gold gap-2"
                size="sm"
                type="button"
                onClick={handleSendMessage}
              >
                <MessageSquare className="h-3.5 w-3.5" /> Send message
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="portal">
          <Card className="bg-card border-border">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <Globe className="h-5 w-5 text-gold" />
                <h3 className="text-lg font-semibold">Student Portal Access</h3>
              </div>

              {/* Enable / disable toggle */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-accent/50">
                <div>
                  <p className="text-sm font-medium">Portal Enabled</p>
                  <p className="text-xs text-muted-foreground">
                    {c.portalEnabled
                      ? "Student can log in to the portal."
                      : "Student cannot access the portal."}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={c.portalEnabled ? "destructive" : "default"}
                  className={!c.portalEnabled ? "gradient-gold text-primary-foreground shadow-gold" : ""}
                  onClick={async () => {
                    await updateCandidate(c.id, { portalEnabled: !c.portalEnabled });
                    toast({
                      title: c.portalEnabled ? "Portal disabled" : "Portal enabled",
                      description: c.portalEnabled
                        ? `${c.firstName} can no longer access the student portal.`
                        : `${c.firstName} can now log in at /student/login`,
                    });
                  }}
                >
                  {c.portalEnabled ? "Disable" : "Enable"}
                </Button>
              </div>

              {/* Portal email */}
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Portal Login Email</label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
                    placeholder={c.email || "student@example.com"}
                    defaultValue={c.portalEmail ?? c.email ?? ""}
                    onBlur={async (e) => {
                      const val = e.target.value.trim();
                      if (val && val !== (c.portalEmail ?? c.email)) {
                        await updateCandidate(c.id, { portalEmail: val });
                        toast({ title: "Portal email updated", description: val });
                      }
                    }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  The email the student uses to log in. Defaults to their main email.
                </p>
              </div>

              {/* Last login */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-accent/50">
                <div>
                  <p className="text-xs text-muted-foreground">Last Portal Login</p>
                  <p className="text-sm font-medium">
                    {c.lastPortalLogin
                      ? new Date(c.lastPortalLogin).toLocaleString()
                      : "Never"}
                  </p>
                </div>
              </div>

              {/* Send login instructions */}
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-border"
                onClick={() => {
                  toast({
                    title: "Instructions sent (demo)",
                    description: `Login instructions would be sent to ${c.portalEmail ?? c.email ?? "N/A"}`,
                  });
                }}
              >
                <Send className="h-3.5 w-3.5" />
                Send Login Instructions
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Record Payment Modal ── */}
      <Dialog open={showPayModal} onOpenChange={setShowPayModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Add a payment for {c.firstName} {c.lastName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (ZAR)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="0.00"
                  className="bg-card border-border"
                />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="bg-card border-border"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <Select value={payMethod} onValueChange={setPayMethod}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reference (optional)</Label>
              <Input
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                placeholder="e.g. ECO-2025-001"
                className="bg-card border-border"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowPayModal(false)}>
                Cancel
              </Button>
              <Button
                className="gradient-gold text-primary-foreground shadow-gold"
                disabled={!payAmount || parseFloat(payAmount) <= 0}
                onClick={handleRecordPayment}
              >
                Record Payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Record Expense Modal ── */}
      <Dialog open={showExpModal} onOpenChange={setShowExpModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Expense</DialogTitle>
            <DialogDescription>
              Track an expense for {c.firstName} {c.lastName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={expDescription}
                onChange={(e) => setExpDescription(e.target.value)}
                placeholder="e.g. Medical examination"
                className="bg-card border-border"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (ZAR)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="0.00"
                  className="bg-card border-border"
                />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="bg-card border-border"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={expCategory} onValueChange={(v) => setExpCategory(v as ExpenseCategory)}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reference (optional)</Label>
              <Input
                value={expReference}
                onChange={(e) => setExpReference(e.target.value)}
                placeholder="e.g. INV-2025-045"
                className="bg-card border-border"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowExpModal(false)}>
                Cancel
              </Button>
              <Button
                className="gradient-gold text-primary-foreground shadow-gold"
                disabled={!expDescription || !expAmount || parseFloat(expAmount) <= 0}
                onClick={handleRecordExpense}
              >
                Record Expense
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
