import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { PipelineStage, DocumentTypeConfig } from "@/services/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

const STAGE_COLOURS = [
  "hsl(var(--stage-screening))",
  "hsl(var(--stage-documents))",
  "hsl(var(--stage-verification))",
  "hsl(var(--stage-medical))",
  "hsl(var(--stage-visa))",
  "hsl(var(--stage-predeparture))",
  "hsl(var(--stage-deployed))",
  "hsl(var(--stage-onhold))",
];

const STEPS = [
  { id: 1, title: "Welcome" },
  { id: 2, title: "Pipeline stages" },
  { id: 3, title: "Document types" },
  { id: 4, title: "Ready" },
];

export default function Onboarding() {
  const { user, organisation, isOnboarded, isLoading, updateOrgSettings, setOnboardingComplete } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>(() =>
    organisation?.settings.pipelineStages?.map((s) => ({ ...s })) ?? []
  );
  const [documentTypes, setDocumentTypes] = useState<DocumentTypeConfig[]>(() =>
    organisation?.settings.documentTypes?.map((d) => ({ ...d })) ?? []
  );

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      navigate("/signin", { replace: true });
      return;
    }
    if (isOnboarded) {
      navigate("/", { replace: true });
      return;
    }
  }, [user, isOnboarded, isLoading, navigate]);

  useEffect(() => {
    if (organisation?.settings.pipelineStages?.length) {
      setPipelineStages(organisation.settings.pipelineStages.map((s) => ({ ...s })));
    }
    if (organisation?.settings.documentTypes?.length) {
      setDocumentTypes(organisation.settings.documentTypes.map((d) => ({ ...d })));
    }
  }, [organisation?.id]);

  async function handleSaveStagesAndNext() {
    if (!pipelineStages.length) return;
    setSaving(true);
    try {
      const withOrder = pipelineStages.map((s, i) => ({ ...s, order: i + 1 }));
      await updateOrgSettings({ pipelineStages: withOrder });
      setStep(3);
    } catch {
      // leave step as is
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDocsAndNext() {
    setSaving(true);
    try {
      await updateOrgSettings({ documentTypes });
      setStep(4);
    } catch {
      // leave step as is
    } finally {
      setSaving(false);
    }
  }

  function addStage() {
    const nextOrder = pipelineStages.length + 1;
    const colour = STAGE_COLOURS[(nextOrder - 1) % STAGE_COLOURS.length] ?? STAGE_COLOURS[0];
    setPipelineStages((prev) => [
      ...prev,
      { id: `stage-${Date.now()}`, name: "New stage", colour, order: nextOrder },
    ]);
  }

  function removeStage(id: string) {
    setPipelineStages((prev) => prev.filter((s) => s.id !== id));
  }

  function updateStage(id: string, patch: Partial<PipelineStage>) {
    setPipelineStages((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function moveStage(id: string, dir: "up" | "down") {
    setPipelineStages((prev) => {
      const i = prev.findIndex((s) => s.id === id);
      if (i === -1) return prev;
      const j = dir === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function addDocumentType() {
    setDocumentTypes((prev) => [
      ...prev,
      { id: `doc-${Date.now()}`, name: "New document", required: false, hasExpiry: false },
    ]);
  }

  function removeDocumentType(id: string) {
    setDocumentTypes((prev) => prev.filter((d) => d.id !== id));
  }

  function updateDocumentType(id: string, patch: Partial<DocumentTypeConfig>) {
    setDocumentTypes((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  async function handleFinish() {
    setSaving(true);
    try {
      await setOnboardingComplete(true);
      navigate("/", { replace: true });
    } catch {
      // leave on page
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading…</div>
      </div>
    );
  }

  if (isOnboarded) {
    return null;
  }

  const orgName = organisation?.name ?? "Your organisation";

  return (
    <div className="min-h-screen w-full bg-background p-4 py-8">
      <div className="mx-auto max-w-2xl space-y-8">
        <div className="flex justify-center gap-2">
          {STEPS.map((s) => (
            <div
              key={s.id}
              className={cn(
                "h-2 w-12 rounded-full transition-colors",
                step >= s.id ? "bg-primary" : "bg-muted"
              )}
            />
          ))}
        </div>

        {step === 1 && (
          <Card className="border-border bg-card shadow-card">
            <CardHeader>
              <CardTitle className="text-gold">Welcome to LunexOS</CardTitle>
              <CardDescription>
                Let’s set up <strong>{orgName}</strong> in a few steps.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button onClick={() => setStep(2)}>Next</Button>
            </CardFooter>
          </Card>
        )}

        {step === 2 && (
          <Card className="border-border bg-card shadow-card">
            <CardHeader>
              <CardTitle>Configure pipeline stages</CardTitle>
              <CardDescription>Rename, add, remove, or reorder stages to match your process.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pipelineStages.map((stage, index) => (
                <div
                  key={stage.id}
                  className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-2"
                >
                  <div className="flex flex-col">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => moveStage(stage.id, "up")}
                      disabled={index === 0}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => moveStage(stage.id, "down")}
                      disabled={index === pipelineStages.length - 1}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <div
                    className="h-8 w-6 rounded border shrink-0"
                    style={{ backgroundColor: stage.colour }}
                    title={stage.name}
                  />
                  <Input
                    value={stage.name}
                    onChange={(e) => updateStage(stage.id, { name: e.target.value })}
                    className="flex-1"
                    placeholder="Stage name"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeStage(stage.id)}
                    disabled={pipelineStages.length <= 1}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" className="w-full" onClick={addStage}>
                <Plus className="mr-2 h-4 w-4" />
                Add stage
              </Button>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                onClick={handleSaveStagesAndNext}
                disabled={pipelineStages.length === 0 || saving}
              >
                {saving ? "Saving…" : "Next"}
              </Button>
            </CardFooter>
          </Card>
        )}

        {step === 3 && (
          <Card className="border-border bg-card shadow-card">
            <CardHeader>
              <CardTitle>Configure document types</CardTitle>
              <CardDescription>Add, remove, or rename document types. Set required and expiry as needed.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {documentTypes.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/30 p-2"
                >
                  <Input
                    value={doc.name}
                    onChange={(e) => updateDocumentType(doc.id, { name: e.target.value })}
                    className="min-w-[140px] flex-1"
                    placeholder="Document name"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={doc.required}
                      onCheckedChange={(c) => updateDocumentType(doc.id, { required: !!c })}
                    />
                    Required
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={doc.hasExpiry}
                      onCheckedChange={(c) => updateDocumentType(doc.id, { hasExpiry: !!c })}
                    />
                    Has expiry
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeDocumentType(doc.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" className="w-full" onClick={addDocumentType}>
                <Plus className="mr-2 h-4 w-4" />
                Add document type
              </Button>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button onClick={handleSaveDocsAndNext} disabled={saving}>
                {saving ? "Saving…" : "Next"}
              </Button>
            </CardFooter>
          </Card>
        )}

        {step === 4 && (
          <Card className="border-border bg-card shadow-card">
            <CardHeader>
              <CardTitle className="text-gold">You’re all set</CardTitle>
              <CardDescription>
                <strong>{orgName}</strong> is configured with {organisation?.settings.pipelineStages.length ?? 0} pipeline stages and{" "}
                {organisation?.settings.documentTypes.length ?? 0} document types. You can change these later in Settings.
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(3)}>
                Back
              </Button>
              <Button onClick={handleFinish} disabled={saving}>
                {saving ? "Loading…" : "Go to dashboard"}
              </Button>
            </CardFooter>
          </Card>
        )}
      </div>
    </div>
  );
}
