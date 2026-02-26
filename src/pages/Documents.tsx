import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, FileText, MessageSquare } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ExpiringDoc {
  candidateId: string;
  candidateName: string;
  candidateStage: string;
  docName: string;
  expiryDate: string;
  daysRemaining: number;
}

export default function Documents() {
  const navigate = useNavigate();
  const { organisation } = useAuth();
  const { candidates, isLoading, error, refetch } = useData();

  const terminology = organisation?.settings?.terminology;
  const candidatePlural = terminology?.candidatePlural ?? "Candidates";

  const allExpiring: ExpiringDoc[] = useMemo(() => {
    const now = Date.now();
    return candidates
      .flatMap((c) =>
        (c.documents ?? [])
          .filter((d) => d.expiryDate)
          .map((d) => {
            const days = Math.ceil(
              (new Date(d.expiryDate!).getTime() - now) /
                (1000 * 60 * 60 * 24)
            );
            return {
              candidateId: c.id,
              candidateName: `${c.firstName} ${c.lastName}`,
              candidateStage: c.stage,
              docName: d.name,
              expiryDate: d.expiryDate!,
              daysRemaining: days,
            };
          })
      )
      .filter((d) => d.daysRemaining <= 90)
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [candidates]);

  const expired = allExpiring.filter((d) => d.daysRemaining <= 0);
  const within30 = allExpiring.filter(
    (d) => d.daysRemaining > 0 && d.daysRemaining <= 30
  );
  const uniqueCandidates = new Set(allExpiring.map((d) => d.candidateId));

  const getUrgencyColor = (days: number) => {
    if (days <= 0) return "text-destructive";
    if (days <= 30) return "text-destructive";
    if (days <= 60) return "text-warning";
    return "text-yellow-400";
  };

  const getUrgencyBg = (days: number) => {
    if (days <= 0) return "bg-destructive/10";
    if (days <= 30) return "bg-destructive/10";
    if (days <= 60) return "bg-warning/10";
    return "bg-yellow-400/10";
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
          <Skeleton className="h-8 w-56 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardContent className="p-4 text-center">
                <Skeleton className="h-8 w-12 mx-auto mb-2" />
                <Skeleton className="h-4 w-20 mx-auto" />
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
        <h1 className="text-2xl font-bold">Documents</h1>
        <p className="text-muted-foreground text-sm">
          Track and manage document expirations
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-destructive">
              {expired.length + within30.length}
            </p>
            <p className="text-xs text-muted-foreground">
              Expiring within 30 days
            </p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-destructive">
              {expired.length}
            </p>
            <p className="text-xs text-muted-foreground">Already expired</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border shadow-card">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{uniqueCandidates.size}</p>
            <p className="text-xs text-muted-foreground">
              {candidatePlural} affected
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border shadow-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-muted-foreground font-medium">
                    {terminology?.candidate ?? "Candidate"}
                  </th>
                  <th className="text-left p-3 text-muted-foreground font-medium">
                    Document
                  </th>
                  <th className="text-left p-3 text-muted-foreground font-medium">
                    Expiry date
                  </th>
                  <th className="text-left p-3 text-muted-foreground font-medium">
                    Days left
                  </th>
                  <th className="text-left p-3 text-muted-foreground font-medium">
                    Stage
                  </th>
                  <th className="text-left p-3 text-muted-foreground font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {allExpiring.map((d, i) => (
                  <tr
                    key={i}
                    className="border-b border-border/50 hover:bg-accent/30 cursor-pointer"
                    onClick={() => navigate(`/candidates/${d.candidateId}`)}
                  >
                    <td className="p-3 font-medium">{d.candidateName}</td>
                    <td className="p-3 flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{" "}
                      {d.docName}
                    </td>
                    <td className="p-3">{d.expiryDate}</td>
                    <td className="p-3">
                      <Badge
                        className={cn(
                          getUrgencyBg(d.daysRemaining),
                          getUrgencyColor(d.daysRemaining),
                          "border-0 text-[10px]"
                        )}
                      >
                        {d.daysRemaining <= 0
                          ? "EXPIRED"
                          : `${d.daysRemaining}d`}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {d.candidateStage}
                    </td>
                    <td className="p-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs border-border gap-1"
                      >
                        <MessageSquare className="h-3 w-3" /> Remind
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {allExpiring.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No documents expiring in the next 90 days.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
