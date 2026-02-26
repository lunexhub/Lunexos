import { useSearchParams } from "react-router-dom";
import { useData } from "@/context/DataContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DollarSign, FileText, MessageSquare, Send } from "lucide-react";

export default function CandidatePortal() {
  const [params] = useSearchParams();
  const { candidates, isLoading, error, refetch } = useData();
  const candidateId = params.get("id") ?? "";
  const candidate = candidates.find((c) => c.id === candidateId);

  if (!candidateId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <p className="text-muted-foreground">Missing candidate link.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 gap-4">
        <p className="text-destructive">{error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <p className="text-muted-foreground">Invalid portal link.</p>
      </div>
    );
  }

  const c = candidate;
  const balance = (c.totalFee ?? 0) - (c.amountPaid ?? 0);

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto space-y-4">
      <div className="text-center py-4">
        <div className="w-12 h-12 rounded-full gradient-gold flex items-center justify-center text-lg font-bold text-primary-foreground mx-auto mb-3">
          LX
        </div>
        <h1 className="text-xl font-bold">Welcome, {c.firstName}!</h1>
        <p className="text-sm text-muted-foreground">
          Your LunexOS application portal
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <h2 className="text-sm font-medium text-muted-foreground mb-3">
            Current stage
          </h2>
          <Badge className="text-white border-0">{c.stage}</Badge>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4" /> Documents
          </h2>
          <div className="space-y-2">
            {(c.documents ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No documents listed.
              </p>
            ) : (
              (c.documents ?? []).map((doc, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-sm"
                >
                  <span>{doc.name}</span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${
                      doc.status === "Verified"
                        ? "text-success border-success"
                        : doc.status === "Uploaded"
                          ? "text-info border-info"
                          : doc.status === "Expired"
                            ? "text-destructive border-destructive"
                            : "text-muted-foreground border-border"
                    }`}
                  >
                    {doc.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
            <DollarSign className="h-4 w-4" /> Balance
          </h2>
          <p className="text-lg font-bold">
            {balance > 0 ? `R${balance.toLocaleString()} outstanding` : "All paid"}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4" /> Message
          </h2>
          <Textarea
            placeholder="Type a message…"
            className="bg-card border-border mb-2 min-h-[80px]"
          />
          <Button
            size="sm"
            className="gradient-gold text-primary-foreground shadow-gold gap-2 w-full"
          >
            <Send className="h-3.5 w-3.5" /> Send
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
