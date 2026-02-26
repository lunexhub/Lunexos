import { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const MOCK_TEMPLATES = [
  { id: "t1", name: "Document request", content: "Hi, please upload your documents at your earliest convenience." },
  { id: "t2", name: "Stage update", content: "Your application has moved to the next stage. We will be in touch." },
  { id: "t3", name: "Payment reminder", content: "A payment of {amount} is due. Please complete at your earliest." },
];

export default function Communications() {
  const { organisation } = useAuth();
  const { candidates, isLoading, error, refetch } = useData();
  const [selectedStage, setSelectedStage] = useState("all");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [customMessage, setCustomMessage] = useState("");

  const pipelineStages = useMemo(
    () => [...(organisation?.settings?.pipelineStages ?? [])].sort((a, b) => a.order - b.order),
    [organisation?.settings?.pipelineStages]
  );
  const stageNames = pipelineStages.map((s) => s.name);

  const allMessages = useMemo(
    () =>
      candidates.flatMap((c) =>
        (c.messages ?? []).map((m) => ({
          ...m,
          candidateName: `${c.firstName} ${c.lastName}`,
        }))
      ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [candidates]
  );

  const filteredCandidates =
    selectedStage === "all"
      ? candidates
      : candidates.filter((c) => c.stage === selectedStage);

  const terminology = organisation?.settings?.terminology;
  const candidatePlural = terminology?.candidatePlural ?? "Candidates";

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
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Communications</h1>
        <p className="text-muted-foreground text-sm">
          Templates, bulk messaging, and history
        </p>
      </div>

      <Tabs defaultValue="templates" className="space-y-4">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="bulk">Bulk message</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="templates">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MOCK_TEMPLATES.map((t) => (
              <Card
                key={t.id}
                className="bg-card border-border shadow-card"
              >
                <CardContent className="p-4">
                  <h3 className="font-medium text-sm mb-2">{t.name}</h3>
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                    {t.content}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-border gap-2"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Use template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="bulk">
          <Card className="bg-card border-border shadow-card">
            <CardContent className="p-6 space-y-4">
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">
                  Select recipients by stage
                </label>
                <Select value={selectedStage} onValueChange={setSelectedStage}>
                  <SelectTrigger className="bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      All {candidatePlural} ({candidates.length})
                    </SelectItem>
                    {stageNames.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s} (
                        {candidates.filter((c) => c.stage === s).length})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">
                  Use template (optional)
                </label>
                <Select
                  value={selectedTemplate}
                  onValueChange={(v) => {
                    setSelectedTemplate(v);
                    const t = MOCK_TEMPLATES.find((x) => x.id === v);
                    setCustomMessage(t?.content ?? "");
                  }}
                >
                  <SelectTrigger className="bg-card border-border">
                    <SelectValue placeholder="Select a template" />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_TEMPLATES.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">
                  Message
                </label>
                <Textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Type your message…"
                  className="bg-card border-border min-h-[120px]"
                />
              </div>
              <Button
                className="gradient-gold text-primary-foreground shadow-gold gap-2"
                disabled={!customMessage.trim() || filteredCandidates.length === 0}
              >
                <Send className="h-4 w-4" /> Send to{" "}
                {filteredCandidates.length} {candidatePlural.toLowerCase()}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="bg-card border-border shadow-card">
            <CardContent className="p-6">
              {allMessages.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p>No messages yet.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {allMessages.slice(0, 50).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-accent/50 text-sm"
                    >
                      <Users className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-gold">
                          {m.candidateName}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {m.type} · {m.date}
                        </p>
                        <p className="mt-1">{m.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
