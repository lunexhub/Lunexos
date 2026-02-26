import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  Edit3,
  Share2,
  Trash2,
  Clock,
  Layers,
  ListChecks,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function Forms() {
  const navigate = useNavigate();
  const { organisation } = useAuth();
  const {
    forms,
    formSubmissions,
    getSubmissionsForForm,
    deleteForm,
    applySubmissionToCandidate,
    createCandidateFromSubmission,
    candidates,
    templates,
    isLoading,
    error,
    refetch,
  } = useData();

  const [shareFormId, setShareFormId] = useState<string | null>(null);
  const [submissionsFormId, setSubmissionsFormId] = useState<string | null>(
    null
  );
  const [applySubmissionId, setApplySubmissionId] = useState<string | null>(null);
  const [applyCandidateId, setApplyCandidateId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const terminology = organisation?.settings?.terminology;
  const candidateLabel = organisation?.settings?.terminology?.candidate ?? "Candidate";

  const submissionsForModal = useMemo(
    () => (submissionsFormId ? getSubmissionsForForm(submissionsFormId) : []),
    [submissionsFormId, getSubmissionsForForm]
  );

  const shareForm = useMemo(
    () => (shareFormId ? forms.find((f) => f.id === shareFormId) : null),
    [shareFormId, forms]
  );

  const fillUrl = useMemo(() => {
    if (typeof window === "undefined" || !shareForm) return "";
    return `${window.location.origin}/fill/${shareForm.id}`;
  }, [shareForm]);

  const filteredForms = useMemo(
    () =>
      forms.filter(
        (f) =>
          f.name.toLowerCase().includes(search.toLowerCase()) ||
          (f.description ?? "").toLowerCase().includes(search.toLowerCase())
      ),
    [forms, search]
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
        <div>
          <Skeleton className="h-8 w-24 mb-2" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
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
          <h1 className="text-2xl font-bold">Forms</h1>
          <p className="text-muted-foreground text-sm">
            Build, share, and track form submissions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Input
            placeholder="Search forms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-40 sm:w-56 bg-secondary/40 border-border text-sm"
          />
          <Button
            onClick={() => navigate("/forms/new")}
            className="gradient-gold text-primary-foreground shadow-gold gap-2 h-9 px-4"
          >
            <FileText className="h-4 w-4" />
            New Form
          </Button>
        </div>
      </div>

      {filteredForms.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
          <p className="text-sm mb-2">No forms found.</p>
          <p className="text-xs mb-4">
            Create your first form to collect {candidateLabel.toLowerCase()} information.
          </p>
          <Button
            onClick={() => navigate("/forms/new")}
            className="gradient-gold text-primary-foreground shadow-gold gap-2 h-9 px-4"
          >
            <FileText className="h-4 w-4" />
            New Form
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredForms.map((form) => {
            const subs = getSubmissionsForForm(form.id);
            const fieldsTotal = form.fields.length;
            const sectionsCount = form.sectionsCount ?? 0;
            const templet =
              form.columnTemplateId != null
                ? templates.find((t) => t.id === form.columnTemplateId) ?? null
                : null;

            return (
              <Card
                key={form.id}
                className="bg-card border-border shadow-card flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gold shrink-0" />
                        <span className="truncate">{form.name}</span>
                      </CardTitle>
                      {form.description && (
                        <CardDescription className="mt-1 text-xs line-clamp-2">
                          {form.description}
                        </CardDescription>
                      )}
                      {templet && (
                        <p className="mt-1 text-[11px] text-muted-foreground truncate">
                          Templet: <span className="text-foreground">{templet.name}</span>
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={form.status === "active" ? "default" : "outline"}
                      className={cn(
                        "text-[10px] uppercase shrink-0",
                        form.status === "active"
                          ? "bg-gold text-gold-foreground border-0"
                          : ""
                      )}
                    >
                      {form.status === "active" ? "Active" : "Draft"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-4">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5" />
                      <span>{fieldsTotal} fields</span>
                      <span className="mx-1">·</span>
                      <span>{sectionsCount} sections</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Last edited {form.lastEdited}</span>
                    </div>
                  </div>

                  {subs.length > 0 && (
                    <div className="text-[11px] text-muted-foreground">
                      <span className="font-medium text-gold">{subs.length}</span>{" "}
                      submissions
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1.5 border-border"
                      onClick={() => setSubmissionsFormId(form.id)}
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      Submissions ({subs.length})
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1.5 border-border"
                      onClick={() => navigate(`/forms/${form.id}/entries`)}
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      Entries
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 text-xs gap-1.5"
                      onClick={() => navigate(`/forms/${form.id}/edit`)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1.5 border-border"
                      onClick={() => setShareFormId(form.id)}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1.5 border-border text-destructive hover:text-destructive"
                      onClick={() => deleteForm(form.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Submissions modal */}
      <Dialog
        open={!!submissionsFormId}
        onOpenChange={() => {
          setSubmissionsFormId(null);
          setApplySubmissionId(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submissions</DialogTitle>
            <DialogDescription>
              View submissions and apply answers to a {candidateLabel.toLowerCase()} profile or create new profiles.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {submissionsForModal.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No submissions yet. Share the form link for people to fill it.
              </p>
            )}
            {submissionsForModal.map((s) => (
              <div
                key={s.id}
                className="border border-border rounded-lg px-3 py-2 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {new Date(s.submittedAt).toLocaleString()}
                  </p>
                  {s.appliedToCandidateId && (
                    <p className="text-[11px] text-emerald-600 font-medium">
                      Applied to {candidateLabel.toLowerCase()}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1"
                    disabled={!!s.appliedToCandidateId}
                    onClick={() => {
                      setApplySubmissionId(s.id);
                      setApplyCandidateId(candidates[0]?.id ?? "");
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Apply to {candidateLabel.toLowerCase()}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1 border-dashed"
                    disabled={!!s.appliedToCandidateId}
                    onClick={() => {
                      void createCandidateFromSubmission(s.id);
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    New {candidateLabel.toLowerCase()}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Apply to candidate modal */}
      <Dialog
        open={!!applySubmissionId}
        onOpenChange={(open) => !open && setApplySubmissionId(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Apply submission to {candidateLabel.toLowerCase()}</DialogTitle>
            <DialogDescription>
              Choose which profile to update with this submission&apos;s answers.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm font-medium">{candidateLabel}</label>
            <Select
              value={applyCandidateId}
              onValueChange={setApplyCandidateId}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={`Select ${candidateLabel.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setApplySubmissionId(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="gradient-gold text-primary-foreground shadow-gold"
              disabled={!applyCandidateId}
              onClick={() => {
                if (applySubmissionId && applyCandidateId) {
                  applySubmissionToCandidate(applySubmissionId, applyCandidateId);
                  setApplySubmissionId(null);
                }
              }}
            >
              Apply
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share modal */}
      <Dialog open={!!shareForm} onOpenChange={() => setShareFormId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Share Form</DialogTitle>
            <DialogDescription>
              Share this link with {candidateLabel.toLowerCase()}s to fill the form. Answers can be applied to a {candidateLabel.toLowerCase()} profile from Submissions.
            </DialogDescription>
          </DialogHeader>
          {shareForm && (
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  {candidateLabel} link
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={fillUrl}
                    className="h-9 bg-secondary/40 border-border text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-9 px-3 text-xs gap-1.5 gradient-gold text-primary-foreground shadow-gold"
                    onClick={() => {
                      void navigator.clipboard.writeText(fillUrl).then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      });
                    }}
                  >
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs flex flex-col items-center justify-center">
                  <div className="w-20 h-20 rounded-md bg-background border border-dashed border-border mb-2" />
                  <span className="text-muted-foreground">QR code</span>
                </div>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-2 border-border text-xs"
                  >
                    WhatsApp share
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-2 border-border text-xs"
                  >
                    Email share
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Link expiry</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="whitespace-nowrap">After days</span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="30"
                      className="h-8 bg-secondary/40 border-border text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="whitespace-nowrap">After submissions</span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="1"
                      className="h-8 bg-secondary/40 border-border text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
