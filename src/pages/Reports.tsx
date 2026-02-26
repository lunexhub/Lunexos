import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const CHART_COLORS = [
  "hsl(38, 92%, 50%)",
  "hsl(210, 80%, 55%)",
  "hsl(160, 84%, 39%)",
  "hsl(270, 60%, 55%)",
  "hsl(25, 95%, 53%)",
  "hsl(175, 80%, 40%)",
];
const tooltipStyle = {
  backgroundColor: "hsl(216, 50%, 14%)",
  border: "1px solid hsl(216, 30%, 22%)",
  borderRadius: "8px",
  color: "hsl(210, 20%, 95%)",
};

export default function Reports() {
  const { organisation } = useAuth();
  const {
    candidates,
    revenueChartData,
    courses,
    isLoading,
    error,
    refetch,
  } = useData();

  const pipelineStages = useMemo(
    () =>
      [...(organisation?.settings?.pipelineStages ?? [])].sort(
        (a, b) => a.order - b.order
      ),
    [organisation?.settings?.pipelineStages]
  );

  const byDestination = useMemo(
    () =>
      Object.entries(
        candidates
          .filter((c) => c.stage === "Deployed")
          .reduce((acc, c) => {
            const d = c.destination || "Unknown";
            acc[d] = (acc[d] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
      ).map(([name, value]) => ({ name, value })),
    [candidates]
  );

  const avgDaysPerStage = useMemo(
    () =>
      pipelineStages.map((stage) => {
        const inStage = candidates.filter((c) => c.stage === stage.name);
        const avg =
          inStage.length > 0
            ? Math.round(
                inStage.reduce((s, c) => s + c.daysInStage, 0) / inStage.length
              )
            : 0;
        return { stage: stage.name, avgDays: avg };
      }),
    [candidates, pipelineStages]
  );

  const docsComplete = useMemo(
    () =>
      candidates.filter((c) =>
        (c.documents ?? []).every((d) => d.status === "Verified")
      ).length,
    [candidates]
  );
  const docsPercentage =
    candidates.length > 0
      ? Math.round((docsComplete / candidates.length) * 100)
      : 0;

  const byCategory = useMemo(
    () =>
      Object.entries(
        candidates.reduce((acc, c) => {
          const key = c.jobCategory || "Unassigned";
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      ).map(([name, value]) => ({ name, value })),
    [candidates]
  );

  const totalDeployed = useMemo(
    () => candidates.filter((c) => c.stage === "Deployed").length,
    [candidates]
  );

  const totalGraduates = useMemo(
    () => courses.reduce((sum, course) => sum + course.graduateIds.length, 0),
    [courses]
  );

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
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-32 bg-muted animate-pulse rounded mb-2" />
            <div className="h-4 w-56 bg-muted animate-pulse rounded" />
          </div>
          <div className="h-9 w-28 bg-muted animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-[250px] bg-muted animate-pulse rounded-lg" />
          <div className="h-[250px] bg-muted animate-pulse rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground text-sm">
            Analytics and insights across all operations
          </p>
        </div>
        <Button variant="outline" className="border-border gap-2">
          <Download className="h-4 w-4" /> Export PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Revenue Trend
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
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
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
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Placements by Destination
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              {byDestination.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  No placements yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byDestination}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, value }) => `${name} (${value})`}
                    >
                      {byDestination.map((_, i) => (
                        <Cell
                          key={i}
                          fill={CHART_COLORS[i % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Avg Days per Stage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={avgDaysPerStage} layout="vertical">
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(215, 20%, 65%)", fontSize: 12 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "hsl(215, 20%, 65%)",
                      fontSize: 11,
                    }}
                    width={100}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="avgDays"
                    fill="hsl(210, 80%, 55%)"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Candidates by Job Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              {byCategory.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  No candidates yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byCategory}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, value }) => `${name} (${value})`}
                    >
                      {byCategory.map((_, i) => (
                        <Cell
                          key={i}
                          fill={CHART_COLORS[i % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gold">{totalDeployed}</p>
            <p className="text-xs text-muted-foreground">Total Deployed</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{docsPercentage}%</p>
            <p className="text-xs text-muted-foreground">Docs Complete</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-success">
              {totalGraduates}
            </p>
            <p className="text-xs text-muted-foreground">School Graduates</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-info">
              {candidates.length}
            </p>
            <p className="text-xs text-muted-foreground">Total Candidates</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
