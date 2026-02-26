import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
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
  DollarSign,
  TrendingUp,
  AlertCircle,
  Download,
  Plus,
  Receipt,
  Eye,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { Payment, Expense, ExpenseCategory } from "@/services/types";

const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "mfa", label: "MFA Attestation" },
  { value: "clinic", label: "Medical / Clinic" },
  { value: "zimsec", label: "ZIMSEC" },
  { value: "transport", label: "Transport" },
  { value: "accommodation", label: "Accommodation" },
  { value: "visa", label: "Visa Fees" },
  { value: "other", label: "Other" },
];

const PAYMENT_METHODS = ["EFT / Bank Transfer", "Cash", "Capitec Pay", "FNB", "Nedbank", "EcoCash", "Mukuru", "WorldRemit", "Other"];

export default function Finances() {
  const navigate = useNavigate();
  const { organisation } = useAuth();
  const {
    candidates,
    revenueChartData,
    dashboardStats,
    updateCandidate,
    isLoading,
    error,
    refetch,
  } = useData();

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  // Payment form state
  const [payCandidateId, setPayCandidateId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("EFT / Bank Transfer");
  const [payReference, setPayReference] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Expense form state
  const [expCandidateId, setExpCandidateId] = useState("");
  const [expDescription, setExpDescription] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("other");
  const [expReference, setExpReference] = useState("");
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));

  const terminology = organisation?.settings?.terminology;
  const candidateLabel = terminology?.candidate ?? "Candidate";

  const totalRevenue = dashboardStats?.totalRevenue ?? candidates.reduce((s, c) => s + (c.amountPaid ?? 0), 0);
  const totalOutstanding = candidates.reduce(
    (s, c) => s + Math.max(0, (c.totalFee ?? 0) - (c.amountPaid ?? 0)),
    0
  );
  const totalExpenses = useMemo(
    () => candidates.reduce((s, c) => s + (c.expenses ?? []).reduce((es, e) => es + e.amount, 0), 0),
    [candidates]
  );
  const revenueThisMonth = dashboardStats?.revenueThisMonth ?? 0;

  const allPayments = useMemo(
    () =>
      candidates
        .flatMap((c) =>
          (c.payments ?? []).map((p) => ({
            ...p,
            candidateName: `${c.firstName} ${c.lastName}`,
          }))
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [candidates]
  );

  const allExpenses = useMemo(
    () =>
      candidates
        .flatMap((c) =>
          (c.expenses ?? []).map((e) => ({
            ...e,
            candidateName: c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : "General",
          }))
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [candidates]
  );

  const overdueCandidates = useMemo(
    () =>
      candidates
        .map((c) => ({
          ...c,
          balance: Math.max(0, (c.totalFee ?? 0) - (c.amountPaid ?? 0)),
        }))
        .filter((c) => c.balance > 0)
        .sort((a, b) => b.balance - a.balance),
    [candidates]
  );

  const resetPaymentForm = () => {
    setPayCandidateId("");
    setPayAmount("");
    setPayMethod("EFT / Bank Transfer");
    setPayReference("");
    setPayDate(new Date().toISOString().slice(0, 10));
  };

  const resetExpenseForm = () => {
    setExpCandidateId("");
    setExpDescription("");
    setExpAmount("");
    setExpCategory("other");
    setExpReference("");
    setExpDate(new Date().toISOString().slice(0, 10));
  };

  const handleRecordPayment = async () => {
    if (!payCandidateId || !payAmount) return;
    const candidate = candidates.find((c) => c.id === payCandidateId);
    if (!candidate) return;
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newPayment: Payment = {
      id: `p-${Date.now()}`,
      candidateId: payCandidateId,
      date: payDate,
      amount,
      method: payMethod,
      reference: payReference || `PAY-${Date.now().toString(36).toUpperCase()}`,
      currency: "ZAR",
    };

    await updateCandidate(payCandidateId, {
      payments: [...(candidate.payments ?? []), newPayment],
      amountPaid: (candidate.amountPaid ?? 0) + amount,
    });

    resetPaymentForm();
    setShowPaymentModal(false);
  };

  const handleRecordExpense = async () => {
    if (!expDescription || !expAmount) return;
    const amount = parseFloat(expAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      candidateId: expCandidateId || undefined,
      description: expDescription,
      amount,
      category: expCategory,
      date: expDate,
      reference: expReference || undefined,
      currency: "ZAR",
    };

    if (expCandidateId) {
      const candidate = candidates.find((c) => c.id === expCandidateId);
      if (candidate) {
        await updateCandidate(expCandidateId, {
          expenses: [...(candidate.expenses ?? []), newExpense],
        });
      }
    }

    resetExpenseForm();
    setShowExpenseModal(false);
  };

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-destructive">{error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardContent className="p-4">
                <Skeleton className="h-5 w-5 mb-2" />
                <Skeleton className="h-8 w-24 mb-1" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Finances</h1>
          <p className="text-muted-foreground text-sm">
            Revenue, payments, expenses, and overdue tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => { resetPaymentForm(); setShowPaymentModal(true); }}
            className="gradient-gold text-primary-foreground shadow-gold gap-2 h-9 px-4"
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
          <Button
            variant="outline"
            onClick={() => { resetExpenseForm(); setShowExpenseModal(true); }}
            className="border-border gap-2 h-9 px-4"
          >
            <Receipt className="h-4 w-4" />
            Record Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4">
            <DollarSign className="h-5 w-5 text-gold mb-2" />
            <p className="text-2xl font-bold">
              R{totalRevenue.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Total revenue</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4">
            <AlertCircle className="h-5 w-5 text-destructive mb-2" />
            <p className="text-2xl font-bold text-destructive">
              R{totalOutstanding.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Outstanding</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4">
            <TrendingUp className="h-5 w-5 text-success mb-2" />
            <p className="text-2xl font-bold">
              R{revenueThisMonth.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4">
            <Receipt className="h-5 w-5 text-warning mb-2" />
            <p className="text-2xl font-bold">
              R{totalExpenses.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Total expenses</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="overdue">
            Overdue
            {overdueCandidates.length > 0 && (
              <Badge className="ml-2 bg-destructive text-white border-0 text-[10px] px-1.5">
                {overdueCandidates.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
        </TabsList>

        {/* ── Overview tab ── */}
        <TabsContent value="overview" className="space-y-6">
          <Card className="bg-card border-border shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Revenue trend (ZAR)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueChartData}>
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "hsl(215, 20%, 65%)", fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "hsl(215, 20%, 65%)", fontSize: 12 }}
                      tickFormatter={(v) => `R${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(216, 50%, 14%)",
                        border: "1px solid hsl(216, 30%, 22%)",
                        borderRadius: "8px",
                        color: "hsl(210, 20%, 95%)",
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="hsl(38, 92%, 50%)"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">
                All transactions
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="border-border gap-2"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Date
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        {candidateLabel}
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Amount
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Method
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Reference
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPayments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-8 text-center text-muted-foreground"
                        >
                          No transactions yet. Click "Record Payment" to add one.
                        </td>
                      </tr>
                    ) : (
                      allPayments.map((p) => (
                        <tr key={p.id} className="border-b border-border/50 hover:bg-accent/30">
                          <td className="p-3">{p.date}</td>
                          <td className="p-3 font-medium">{p.candidateName}</td>
                          <td className="p-3 text-gold font-medium">
                            R{p.amount.toLocaleString()}
                          </td>
                          <td className="p-3 text-muted-foreground">{p.method}</td>
                          <td className="p-3 text-muted-foreground">
                            {p.reference}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Overdue tab ── */}
        <TabsContent value="overdue">
          <Card className="bg-card border-border shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                {candidateLabel}s with outstanding balances
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        {candidateLabel}
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Stage
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Total Fee
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Paid
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Balance
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {overdueCandidates.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-8 text-center text-muted-foreground"
                        >
                          No outstanding balances. All fees are paid up!
                        </td>
                      </tr>
                    ) : (
                      overdueCandidates.map((c) => (
                        <tr
                          key={c.id}
                          className="border-b border-border/50 hover:bg-accent/30"
                        >
                          <td className="p-3 font-medium">
                            {c.firstName} {c.lastName}
                          </td>
                          <td className="p-3 text-muted-foreground">{c.stage}</td>
                          <td className="p-3">R{(c.totalFee ?? 0).toLocaleString()}</td>
                          <td className="p-3 text-success">
                            R{(c.amountPaid ?? 0).toLocaleString()}
                          </td>
                          <td className="p-3">
                            <Badge className="bg-destructive/10 text-destructive border-0 text-xs">
                              R{c.balance.toLocaleString()}
                            </Badge>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs border-border gap-1"
                                onClick={() => {
                                  resetPaymentForm();
                                  setPayCandidateId(c.id);
                                  setShowPaymentModal(true);
                                }}
                              >
                                <Plus className="h-3 w-3" /> Pay
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs border-border gap-1"
                                onClick={() => navigate(`/candidates/${c.id}`)}
                              >
                                <Eye className="h-3 w-3" /> View
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Expenses tab ── */}
        <TabsContent value="expenses">
          <Card className="bg-card border-border shadow-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">
                All expenses
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="border-border gap-2"
                onClick={() => { resetExpenseForm(); setShowExpenseModal(true); }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Expense
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Date
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Description
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Category
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        {candidateLabel}
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Amount
                      </th>
                      <th className="text-left p-3 text-muted-foreground font-medium">
                        Reference
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {allExpenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-8 text-center text-muted-foreground"
                        >
                          No expenses recorded yet. Click "Record Expense" to add one.
                        </td>
                      </tr>
                    ) : (
                      allExpenses.map((e) => (
                        <tr key={e.id} className="border-b border-border/50 hover:bg-accent/30">
                          <td className="p-3">{e.date}</td>
                          <td className="p-3 font-medium">{e.description}</td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-[10px] border-border">
                              {EXPENSE_CATEGORIES.find((c) => c.value === e.category)?.label ?? e.category}
                            </Badge>
                          </td>
                          <td className="p-3 text-muted-foreground">{e.candidateName}</td>
                          <td className="p-3 text-warning font-medium">
                            R{e.amount.toLocaleString()}
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {e.reference ?? "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Record Payment Modal ── */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Add a payment against a {candidateLabel.toLowerCase()}&apos;s account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{candidateLabel}</Label>
              <Select value={payCandidateId} onValueChange={setPayCandidateId}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue placeholder={`Select ${candidateLabel.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.firstName} {c.lastName}
                      {(c.totalFee ?? 0) - (c.amountPaid ?? 0) > 0 && (
                        <span className="ml-2 text-destructive text-xs">
                          (R{((c.totalFee ?? 0) - (c.amountPaid ?? 0)).toLocaleString()} due)
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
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
              <Button variant="outline" onClick={() => setShowPaymentModal(false)}>
                Cancel
              </Button>
              <Button
                className="gradient-gold text-primary-foreground shadow-gold"
                disabled={!payCandidateId || !payAmount || parseFloat(payAmount) <= 0}
                onClick={handleRecordPayment}
              >
                Record Payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Record Expense Modal ── */}
      <Dialog open={showExpenseModal} onOpenChange={setShowExpenseModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Expense</DialogTitle>
            <DialogDescription>
              Track a business expense. Optionally link it to a {candidateLabel.toLowerCase()}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={expDescription}
                onChange={(e) => setExpDescription(e.target.value)}
                placeholder="e.g. Medical examination for Rumbi"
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
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{candidateLabel} (optional)</Label>
              <Select value={expCandidateId || "__none__"} onValueChange={(v) => setExpCandidateId(v === "__none__" ? "" : v)}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue placeholder="General expense" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">General (no {candidateLabel.toLowerCase()})</SelectItem>
                  {candidates.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.firstName} {c.lastName}
                    </SelectItem>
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
              <Button variant="outline" onClick={() => setShowExpenseModal(false)}>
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
