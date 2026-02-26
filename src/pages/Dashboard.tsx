import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Plane,
  DollarSign,
  AlertTriangle,
  UserPlus,
  CreditCard,
  FileText,
  MessageSquare,
  ArrowRight,
  Clock,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, FunnelChart, Funnel, LabelList, Cell } from "recharts";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { cn } from "@/lib/utils";

type IconComp = typeof ArrowRight;
const ACTIVITY_ICONS: Record<string, IconComp> = {
  stage_change: ArrowRight,
  payment: DollarSign,
  document: FileText,
  message: MessageSquare,
  system: UserPlus,
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, organisation } = useAuth();
  const {
    candidates,
    dashboardStats,
    activities,
    revenueChartData,
    isLoading,
    error,
    refetch,
  } = useData();

  const terminology = organisation?.settings?.terminology;
  const candidateLabel = terminology?.candidate ?? "Candidate";
  const candidatePlural = terminology?.candidatePlural ?? "Candidates";
  const pipelineLabel = terminology?.pipeline ?? "Pipeline";

  const stats = dashboardStats;
  const pipelineStages = organisation?.settings?.pipelineStages ?? [];
  const pipelineData = [...pipelineStages]
    .sort((a, b) => a.order - b.order)
    .map((stage) => ({
      name: stage.name,
      value: stats?.stageCounts?.[stage.name] ?? 0,
      fill: stage.colour,
    }))
    .filter((d) => d.value > 0 || pipelineStages.some((s) => s.name === d.name));

  const expiringDocs = candidates.flatMap((c) =>
    (c.documents ?? [])
      .filter((d) => d.expiryDate)
      .map((d) => ({
        ...d,
        candidateName: `${c.firstName} ${c.lastName}`,
        candidateId: c.id,
      }))
  ).filter((d) => {
    if (!d.expiryDate) return false;
    const diff = Math.ceil((new Date(d.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff <= 30 && diff > 0;
  });

  const stuckCandidates = candidates.filter(
    (c) => c.daysInStage > 14 && c.stage !== "Deployed"
  );
  const overduePayments = candidates.filter(
    (c) => (c.totalFee - c.amountPaid) > 0 && c.stage !== "Screening"
  );

  const statCards = [
    {
      title: `${candidatePlural} in ${pipelineLabel}`,
      value: stats?.inPipeline ?? 0,
      icon: Users,
      accent: "text-info",
    },
    {
      title: "Deployed",
      value: stats?.deployed ?? 0,
      icon: Plane,
      accent: "text-success",
    },
    {
      title: "Revenue collected",
      value: `R${(stats?.totalRevenue ?? 0).toLocaleString()}`,
      icon: DollarSign,
      accent: "text-gold",
    },
    {
      title: "Outstanding",
      value: `R${candidates.reduce((s, c) => s + (c.totalFee - c.amountPaid), 0).toLocaleString()}`,
      icon: CreditCard,
      accent: "text-warning",
    },
    {
      title: "Docs expiring (30d)",
      value: stats?.expiringDocuments ?? expiringDocs.length,
      icon: AlertTriangle,
      accent: "text-destructive",
    },
  ];

  const ActivityIcon = ArrowRight;

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-destructive">{error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 rounded bg-muted animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardContent className="p-4">
                <div className="h-20 rounded bg-muted animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Welcome back, {user?.name ?? "User"}. Here’s your overview.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => (
          <Card key={card.title} className="bg-card border-border shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <card.icon className={cn("h-5 w-5", card.accent)} />
              </div>
              <p className="text-2xl font-bold">{card.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{card.title}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {pipelineLabel} funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <FunnelChart>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(216, 50%, 14%)",
                      border: "1px solid hsl(216, 30%, 22%)",
                      borderRadius: "8px",
                      color: "hsl(210, 20%, 95%)",
                    }}
                  />
                  <Funnel dataKey="value" data={pipelineData} isAnimationActive>
                    {pipelineData.map((entry, index) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                    <LabelList
                      dataKey="name"
                      position="right"
                      fill="hsl(215, 20%, 65%)"
                      fontSize={12}
                    />
                    <LabelList
                      dataKey="value"
                      position="center"
                      fill="white"
                      fontWeight={700}
                      fontSize={14}
                    />
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Monthly revenue (ZAR)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Recent activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[350px] overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activity.</p>
            ) : (
              activities.map((a) => {
                const Icon = ACTIVITY_ICONS[a.type] ?? ActivityIcon;
                return (
                  <div key={a.id} className="flex items-start gap-3 text-sm">
                    <div className="mt-0.5 p-1.5 rounded-md bg-accent">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-foreground">
                        <span className="font-medium text-gold">{a.candidateName ?? "Someone"}</span>{" "}
                        {a.action}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {a.userName} · {a.timestamp}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" /> Urgent alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[350px] overflow-y-auto">
            {expiringDocs.map((d, i) => (
              <div
                key={`exp-${i}`}
                className="flex items-center gap-3 p-2 rounded-lg bg-destructive/10 text-sm"
              >
                <FileText className="h-4 w-4 text-destructive shrink-0" />
                <div>
                  <p className="text-foreground">
                    {d.candidateName} — <span className="font-medium">{d.name}</span> expires{" "}
                    {d.expiryDate}
                  </p>
                </div>
              </div>
            ))}
            {stuckCandidates.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 p-2 rounded-lg bg-warning/10 text-sm"
              >
                <Clock className="h-4 w-4 text-warning shrink-0" />
                <p className="text-foreground">
                  {c.firstName} {c.lastName} stuck in{" "}
                  <span className="font-medium">{c.stage}</span> for {c.daysInStage} days
                </p>
              </div>
            ))}
            {overduePayments.slice(0, 5).map((c) => {
              const owed = c.totalFee - c.amountPaid;
              const nextStage = pipelineStages
                .slice()
                .sort((a, b) => a.order - b.order)
                .find((s) => s.order > (pipelineStages.find((ps) => ps.name === c.stage)?.order ?? 0));
              return (
                <div
                  key={`pay-${c.id}`}
                  className="flex items-center gap-3 p-2 rounded-lg bg-gold/10 text-sm cursor-pointer hover:bg-gold/20 transition-colors"
                  onClick={() => navigate(`/candidates/${c.id}`)}
                >
                  <DollarSign className="h-4 w-4 text-gold shrink-0" />
                  <p className="text-foreground">
                    {c.firstName} {c.lastName} —{" "}
                    <span className="font-medium text-destructive">
                      R{owed.toLocaleString()} outstanding
                    </span>
                    {nextStage && (
                      <span className="text-muted-foreground">
                        {" "}— blocked from {nextStage.name}
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
            {expiringDocs.length === 0 &&
              stuckCandidates.length === 0 &&
              overduePayments.length === 0 && (
                <p className="text-sm text-muted-foreground">No urgent alerts.</p>
              )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => navigate("/candidates")}
          className="gradient-gold text-primary-foreground shadow-gold gap-2"
        >
          <UserPlus className="h-4 w-4" /> Add {candidateLabel}
        </Button>
        <Button
          variant="outline"
          className="border-border gap-2"
          onClick={() => navigate("/finances")}
        >
          <CreditCard className="h-4 w-4" /> Record payment
        </Button>
        <Button
          variant="outline"
          className="border-border gap-2"
          onClick={() => navigate("/pipeline")}
        >
          <ArrowRight className="h-4 w-4" /> View {pipelineLabel}
        </Button>
        <Button
          variant="outline"
          className="border-border gap-2"
          onClick={() => navigate("/documents")}
        >
          <FileText className="h-4 w-4" /> Check Documents
        </Button>
      </div>
    </div>
  );
}
