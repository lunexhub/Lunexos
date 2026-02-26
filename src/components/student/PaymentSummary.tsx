import { Card, CardContent } from "@/components/ui/card";
import { DollarSign } from "lucide-react";
import type { Candidate } from "@/services/types";
import { cn } from "@/lib/utils";

interface PaymentSummaryProps {
  candidate: Candidate;
}

export function PaymentSummary({ candidate }: PaymentSummaryProps) {
  const c = candidate;
  const balance = (c.totalFee ?? 0) - (c.amountPaid ?? 0);
  const paidPercent = c.totalFee > 0 ? Math.round(((c.amountPaid ?? 0) / c.totalFee) * 100) : 0;

  const paymentStatus =
    balance <= 0
      ? { label: "Fully Paid", variant: "text-success" as const }
      : paidPercent > 0
        ? { label: "Partly Paid", variant: "text-yellow-600 dark:text-yellow-400" as const }
        : { label: "Unpaid", variant: "text-destructive" as const };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <DollarSign className="h-5 w-5 text-gold" />
        <h2 className="text-lg font-semibold">Financial Summary</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total Fee</p>
            <p className="text-xl font-bold">R{(c.totalFee ?? 0).toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Amount Paid</p>
            <p className="text-xl font-bold text-success">R{(c.amountPaid ?? 0).toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Balance</p>
            <p className={cn("text-xl font-bold", balance > 0 ? "text-destructive" : "text-success")}>
              R{balance.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Payment Status</span>
        <span className={cn("font-medium", paymentStatus.variant)}>
          {paymentStatus.label}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            balance <= 0 ? "bg-success" : paidPercent > 0 ? "bg-yellow-500" : "bg-muted-foreground"
          )}
          style={{ width: `${Math.min(100, paidPercent)}%` }}
        />
      </div>

      {/* Payment history */}
      {(c.payments ?? []).length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Payment History</h3>
          <div className="space-y-2">
            {[...(c.payments ?? [])].reverse().map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3 rounded-lg bg-accent/50 text-sm"
              >
                <div>
                  <p className="font-medium">
                    R{p.amount.toLocaleString()}{" "}
                    <span className="text-muted-foreground font-normal">via {p.method}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{p.date} · Ref: {p.reference}</p>
                </div>
                <span className="text-success text-xs font-medium">✓</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(c.payments ?? []).length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">No payments recorded yet.</p>
      )}
    </div>
  );
}
