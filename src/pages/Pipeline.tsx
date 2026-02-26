import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, AlertTriangle, DollarSign, GripVertical } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/services/types";
import type { PipelineStage } from "@/services/types";

const CANDIDATE_ID_PREFIX = "candidate-";
const STAGE_ID_PREFIX = "stage-";

function KanbanCard({
  c,
  getUrgentIndicator,
  navigate,
}: {
  c: Candidate;
  getUrgentIndicator: (c: Candidate) => { hasExpiringDoc: boolean; hasOverdue: boolean };
  navigate: (path: string) => void;
}) {
  const id = c.id;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `${CANDIDATE_ID_PREFIX}${id}`,
    data: { candidateId: id },
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;
  const { hasExpiringDoc, hasOverdue } = getUrgentIndicator(c);
  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "bg-card border-border shadow-card hover:border-primary/30 transition-all cursor-pointer",
        isDragging && "opacity-80 shadow-lg z-50"
      )}
      onClick={() => navigate(`/candidates/${c.id}`)}
    >
      <CardContent className="p-3">
        <div className="flex items-center gap-2 mb-2">
          <button
            type="button"
            className="touch-none p-0.5 rounded hover:bg-accent cursor-grab active:cursor-grabbing"
            {...listeners}
            {...attributes}
            onClick={(e) => e.stopPropagation()}
            aria-label="Drag to move"
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </button>
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-xs font-bold text-gold shrink-0">
            {c.firstName[0]}
            {c.lastName[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">
              {c.firstName} {c.lastName}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {c.destination ?? "—"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "text-[11px] flex items-center gap-1",
              (c.daysInStage ?? 0) > 14
                ? "text-destructive font-medium"
                : "text-muted-foreground"
            )}
          >
            <Clock className="h-3 w-3" /> {c.daysInStage ?? 0}d
          </span>
          {hasExpiringDoc && (
            <AlertTriangle className="h-3 w-3 text-warning shrink-0" />
          )}
          {hasOverdue && (
            <DollarSign className="h-3 w-3 text-destructive shrink-0" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function KanbanColumn({
  stage,
  stageCandidates,
  getUrgentIndicator,
  navigate,
}: {
  stage: PipelineStage;
  stageCandidates: Candidate[];
  getUrgentIndicator: (c: Candidate) => { hasExpiringDoc: boolean; hasOverdue: boolean };
  navigate: (path: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${STAGE_ID_PREFIX}${stage.name}`,
    data: { stageName: stage.name },
  });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-w-[240px] flex-shrink-0 rounded-lg border-2 border-dashed transition-colors",
        isOver ? "border-primary bg-primary/5" : "border-transparent"
      )}
    >
      <div className="flex items-center gap-2 mb-3 px-1">
        <div
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: stage.colour }}
        />
        <span className="text-sm font-medium">{stage.name}</span>
        <Badge
          variant="outline"
          className="text-[10px] ml-auto border-border"
        >
          {stageCandidates.length}
        </Badge>
      </div>
      <div className="space-y-2">
        {stageCandidates.map((c) => (
          <KanbanCard
            key={c.id}
            c={c}
            getUrgentIndicator={getUrgentIndicator}
            navigate={navigate}
          />
        ))}
        {stageCandidates.length === 0 && (
          <div className="text-center py-6 text-xs text-muted-foreground border border-dashed border-border rounded-lg">
            No candidates
          </div>
        )}
      </div>
    </div>
  );
}

export default function Pipeline() {
  const navigate = useNavigate();
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const { organisation } = useAuth();
  const { candidates, isLoading, error, refetch, updateCandidate } = useData();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over?.id || typeof over.id !== "string") return;
      const candidateId = active.data.current?.candidateId;
      const stageId = String(over.id);
      if (!candidateId || !stageId.startsWith(STAGE_ID_PREFIX)) return;
      const stageName = stageId.slice(STAGE_ID_PREFIX.length);
      const candidate = candidates.find((c) => c.id === candidateId);
      if (!candidate || candidate.stage === stageName) return;
      await updateCandidate(candidateId, {
        stage: stageName,
        stageDate: new Date().toISOString().slice(0, 10),
        daysInStage: 0,
      });
    },
    [candidates, updateCandidate]
  );

  const pipelineStages = useMemo(
    () => [...(organisation?.settings?.pipelineStages ?? [])].sort((a, b) => a.order - b.order),
    [organisation?.settings?.pipelineStages]
  );

  const getUrgentIndicator = (c: (typeof candidates)[0]) => {
    const hasExpiringDoc = (c.documents ?? []).some((d) => {
      if (!d.expiryDate) return false;
      const days = Math.ceil(
        (new Date(d.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      return days <= 60;
    });
    const hasOverdue =
      (c.totalFee ?? 0) - (c.amountPaid ?? 0) > 0 && c.stage !== "Screening";
    return { hasExpiringDoc, hasOverdue };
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
      <div className="space-y-6 min-w-0 w-full max-w-full">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="w-full min-w-0 overflow-x-auto pb-4">
          <div className="flex gap-3 w-max min-w-full">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="min-w-[240px] space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const pipelineLabel = organisation?.settings?.terminology?.pipeline ?? "Pipeline";

  return (
    <div className="space-y-6 min-w-0 w-full max-w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold truncate">{pipelineLabel}</h1>
          <p className="text-muted-foreground text-sm">
            Track progress through every stage
          </p>
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as "kanban" | "list")}>
          <TabsList className="bg-card border border-border">
            <TabsTrigger value="kanban">Kanban</TabsTrigger>
            <TabsTrigger value="list">List</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === "kanban" ? (
        <div className="w-full min-w-0 overflow-x-auto overflow-y-visible pb-4">
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <div className="flex gap-3 w-max min-w-full">
              {pipelineStages.map((stage) => (
                <KanbanColumn
                  key={stage.name}
                  stage={stage}
                  stageCandidates={candidates.filter((c) => c.stage === stage.name)}
                  getUrgentIndicator={getUrgentIndicator}
                  navigate={navigate}
                />
              ))}
            </div>
          </DndContext>
        </div>
      ) : (
        <Card className="bg-card border-border min-w-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto min-w-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-muted-foreground font-medium">
                      Name
                    </th>
                    <th className="text-left p-3 text-muted-foreground font-medium">
                      Stage
                    </th>
                    <th className="text-left p-3 text-muted-foreground font-medium">
                      Destination
                    </th>
                    <th className="text-left p-3 text-muted-foreground font-medium">
                      Days
                    </th>
                    <th className="text-left p-3 text-muted-foreground font-medium">
                      Staff
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {candidates
                    .filter((c) => c.stage !== "On Hold")
                    .sort((a, b) => {
                      const ai = pipelineStages.findIndex(
                        (s) => s.name === a.stage
                      );
                      const bi = pipelineStages.findIndex(
                        (s) => s.name === b.stage
                      );
                      return ai - bi;
                    })
                    .map((c) => {
                      const stageColour = pipelineStages.find(
                        (s) => s.name === c.stage
                      )?.colour;
                      return (
                        <tr
                          key={c.id}
                          className="border-b border-border/50 hover:bg-accent/50 cursor-pointer transition-colors"
                          onClick={() => navigate(`/candidates/${c.id}`)}
                        >
                          <td className="p-3 font-medium">
                            {c.firstName} {c.lastName}
                          </td>
                          <td className="p-3">
                            <Badge
                              className="text-white text-[10px] border-0"
                              style={
                                stageColour
                                  ? { backgroundColor: stageColour }
                                  : undefined
                              }
                            >
                              {c.stage}
                            </Badge>
                          </td>
                          <td className="p-3">{c.destination ?? "—"}</td>
                          <td
                            className={cn(
                              "p-3",
                              c.daysInStage > 14 &&
                                "text-destructive font-medium"
                            )}
                          >
                            {c.daysInStage}d
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {c.assignedStaff ?? "—"}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
