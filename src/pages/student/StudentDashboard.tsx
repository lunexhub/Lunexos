/**
 * Student portal dashboard — main view after login.
 * Route: /student/dashboard
 */

import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useStudentAuth } from "@/context/StudentAuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge, docStatusToVariant } from "@/components/student/StatusBadge";
import { PaymentSummary } from "@/components/student/PaymentSummary";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Upload,
  MapPin,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { candidate } = useStudentAuth();

  if (!candidate) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>Unable to load your profile. Please log in again.</p>
      </div>
    );
  }

  const c = candidate;
  const balance = (c.totalFee ?? 0) - (c.amountPaid ?? 0);
  const docs = c.documents ?? [];

  // Categorise documents
  const notUploaded = docs.filter((d) => d.status === "Not Uploaded");
  const uploaded = docs.filter((d) => d.status === "Uploaded");
  const verified = docs.filter((d) => d.status === "Verified");
  const expired = docs.filter((d) => d.status === "Expired");

  // Urgent items: not-uploaded docs + overdue payments
  const urgentItems: { type: "document" | "payment"; label: string; sub: string }[] = [];

  notUploaded.forEach((d) => {
    urgentItems.push({
      type: "document",
      label: d.name,
      sub: "Required — please upload as soon as possible",
    });
  });

  expired.forEach((d) => {
    urgentItems.push({
      type: "document",
      label: `${d.name} (Expired)`,
      sub: d.expiryDate ? `Expired on ${d.expiryDate}` : "Document has expired",
    });
  });

  if (balance > 0) {
    urgentItems.push({
      type: "payment",
      label: `Payment of R${balance.toLocaleString()} outstanding`,
      sub: "Please make payment to avoid delays",
    });
  }

  // Stage progress
  const stageHistory = c.stageHistory ?? [];
  const completedStages = stageHistory.filter((h) => h.exitDate);
  const currentStage = c.stage;

  // Timeline from stage history + messages
  const timelineItems = useMemo(() => {
    const items: { date: string; label: string; type: "stage" | "document" | "payment" | "message" }[] = [];

    stageHistory.forEach((h) => {
      items.push({
        date: h.enteredDate,
        label: h.exitDate
          ? `Completed ${h.stage} stage`
          : `Entered ${h.stage} stage`,
        type: "stage",
      });
    });

    (c.payments ?? []).forEach((p) => {
      items.push({
        date: p.date,
        label: `Payment of R${p.amount.toLocaleString()} received`,
        type: "payment",
      });
    });

    (c.messages ?? []).forEach((m) => {
      items.push({
        date: m.date.slice(0, 10),
        label: m.direction === "sent" ? `Message sent: ${m.content.slice(0, 60)}…` : `Message received: ${m.content.slice(0, 60)}…`,
        type: "message",
      });
    });

    // Sort descending
    items.sort((a, b) => b.date.localeCompare(a.date));
    return items.slice(0, 10);
  }, [stageHistory, c.payments, c.messages]);

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-bold">👋 Welcome back, {c.firstName}!</h1>
        <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {c.destination || "—"}
          </span>
          <span className="flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5" />
            {c.jobCategory || "—"}
          </span>
          <StatusBadge variant="info" label={c.stage} />
        </div>
      </div>

      {/* Journey status cards */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
          Your Journey Status
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Stages completed */}
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <CheckCircle2 className="h-5 w-5 text-success mx-auto mb-1" />
              <p className="text-xl font-bold">{completedStages.length}</p>
              <p className="text-[11px] text-muted-foreground">Stages Complete</p>
            </CardContent>
          </Card>

          {/* Documents */}
          <Card className={cn("border-border", notUploaded.length > 0 ? "bg-destructive/5 border-destructive/30" : "bg-card")}>
            <CardContent className="p-4 text-center">
              <FileText className={cn("h-5 w-5 mx-auto mb-1", notUploaded.length > 0 ? "text-destructive" : "text-success")} />
              <p className="text-xl font-bold">
                {notUploaded.length > 0 ? notUploaded.length : "✅"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {notUploaded.length > 0 ? "Docs Needed" : "Docs Complete"}
              </p>
            </CardContent>
          </Card>

          {/* Payment */}
          <Card className={cn("border-border", balance > 0 ? "bg-yellow-500/5 border-yellow-500/30" : "bg-card")}>
            <CardContent className="p-4 text-center">
              <span className="text-lg mb-1 block">{balance <= 0 ? "✅" : "🟡"}</span>
              <p className="text-xl font-bold">
                {balance <= 0 ? "Paid" : `R${balance.toLocaleString()}`}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {balance <= 0 ? "Fully Paid" : "Outstanding"}
              </p>
            </CardContent>
          </Card>

          {/* Current stage */}
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <Clock className="h-5 w-5 text-gold mx-auto mb-1" />
              <p className="text-sm font-bold truncate">{currentStage}</p>
              <p className="text-[11px] text-muted-foreground">{c.daysInStage}d in stage</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Urgent alerts */}
      {urgentItems.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-destructive mb-3 uppercase tracking-wide flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Urgent Actions Needed ({urgentItems.length})
          </h2>
          <div className="space-y-2">
            {urgentItems.map((item, i) => (
              <Card key={i} className="bg-destructive/5 border-destructive/30">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="text-lg shrink-0">🔴</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.sub}</p>
                    </div>
                  </div>
                  {item.type === "document" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
                      onClick={() => navigate("/student/documents")}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Key metrics row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Program</p>
            <p className="text-sm font-semibold">{c.jobCategory || "—"}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{c.destination}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Payment Status</p>
            <p className="text-sm font-semibold">
              R{(c.amountPaid ?? 0).toLocaleString()} / R{(c.totalFee ?? 0).toLocaleString()}
            </p>
            <StatusBadge
              variant={balance <= 0 ? "success" : balance < c.totalFee ? "warning" : "danger"}
              label={balance <= 0 ? "Fully Paid" : "Partly Paid"}
              className="mt-1"
            />
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Documents</p>
            <p className="text-sm font-semibold">
              {verified.length + uploaded.length} / {docs.length} submitted
            </p>
            {notUploaded.length > 0 && (
              <p className="text-xs text-destructive mt-0.5">
                {notUploaded.length} still required
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment summary */}
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <PaymentSummary candidate={c} />
        </CardContent>
      </Card>

      {/* Timeline */}
      {timelineItems.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide flex items-center gap-2">
            📅 Recent Updates
          </h2>
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="space-y-3">
                {timelineItems.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm">
                    <div className="mt-1.5 w-2 h-2 rounded-full shrink-0 bg-muted-foreground/40" />
                    <div className="min-w-0">
                      <p className="text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.date}</p>
                    </div>
                    {item.type === "payment" && <span className="text-success ml-auto shrink-0">✓</span>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
