import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type {
  FormDefinition,
  FormField,
  FormFieldType,
  FieldLayout,
  TemplatePrimaryDestination,
} from "@/data/forms";
import { useData } from "@/context/DataContext";
import type { ColumnTemplate } from "@/services/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  GripVertical,
  Trash2,
  Type,
  Mail,
  Hash,
  Calendar,
  List,
  CircleDot,
  CheckSquare,
  FileUp,
  Image as ImageIcon,
  DollarSign,
  Heading,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Minus,
  FileText,
  Grid3X3,
  PenLine,
  PanelRight,
  Eye,
  Pencil,
  Smartphone,
  Tablet,
  Monitor,
  Upload,
  Bold,
  Italic,
  Underline,
  Plus,
  X,
  CheckCircle2,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { TextFormatting, TextAlignment, FontSize } from "@/data/forms";
import { CANDIDATE_FIELD_OPTIONS } from "@/data/forms";
import { cn } from "@/lib/utils";
import { FormFieldRenderer } from "@/components/FormFieldRenderer";
import { toast } from "@/components/ui/use-toast";

const PALETTE_PREFIX = "palette-";

type PreviewMode = "desktop" | "tablet" | "mobile";

const FIELD_PALETTE: { type: FormFieldType; label: string; icon: React.ReactNode }[] = [
  { type: "text", label: "Text", icon: <Type className="h-3.5 w-3.5" /> },
  { type: "longText", label: "Long text", icon: <AlignCenter className="h-3.5 w-3.5" /> },
  { type: "email", label: "Email", icon: <Mail className="h-3.5 w-3.5" /> },
  { type: "number", label: "Number", icon: <Hash className="h-3.5 w-3.5" /> },
  { type: "phone", label: "Phone", icon: <Hash className="h-3.5 w-3.5" /> },
  { type: "date", label: "Date", icon: <Calendar className="h-3.5 w-3.5" /> },
  { type: "dropdown", label: "Select", icon: <List className="h-3.5 w-3.5" /> },
  { type: "radio", label: "Radio", icon: <CircleDot className="h-3.5 w-3.5" /> },
  { type: "checkboxes", label: "Checkboxes", icon: <CheckSquare className="h-3.5 w-3.5" /> },
  { type: "skillMatrix", label: "Skill matrix", icon: <Grid3X3 className="h-3.5 w-3.5" /> },
  { type: "sectionHeading", label: "Section heading", icon: <Heading className="h-3.5 w-3.5" /> },
  { type: "divider", label: "Divider", icon: <Minus className="h-3.5 w-3.5" /> },
  { type: "paragraph", label: "Paragraph", icon: <FileText className="h-3.5 w-3.5" /> },
  { type: "terms", label: "Terms", icon: <FileText className="h-3.5 w-3.5" /> },
  { type: "fileUpload", label: "File upload", icon: <FileUp className="h-3.5 w-3.5" /> },
  { type: "image", label: "Image", icon: <ImageIcon className="h-3.5 w-3.5" /> },
  { type: "signature", label: "Signature", icon: <PenLine className="h-3.5 w-3.5" /> },
  { type: "price", label: "Price", icon: <DollarSign className="h-3.5 w-3.5" /> },
];

const PALETTE_GROUPS: { label: string; types: FormFieldType[] }[] = [
  {
    label: "Text inputs",
    types: ["text", "longText", "email", "number", "phone", "date"],
  },
  {
    label: "Choice fields",
    types: ["dropdown", "radio", "checkboxes", "skillMatrix"],
  },
  {
    label: "Layout",
    types: ["sectionHeading", "divider", "paragraph", "terms"],
  },
  {
    label: "Advanced",
    types: ["fileUpload", "image", "signature", "price"],
  },
];

function getFieldTypeIcon(type: FormFieldType): React.ReactNode {
  const item = FIELD_PALETTE.find((p) => p.type === type);
  return item ? item.icon : <Type className="h-3.5 w-3.5" />;
}

function getSpanBadgeLabel(colSpan: number, rowSpan?: number): string {
  let width: string;
  if (colSpan === 12) width = "Full width";
  else if (colSpan === 6) width = "Half width";
  else if (colSpan === 4) width = "One third";
  else if (colSpan === 3) width = "Quarter";
  else width = `${colSpan} cols`;
  if (rowSpan != null && rowSpan > 1) return `${width} × ${rowSpan} rows`;
  return width;
}

function getDefaultConfig(type: FormFieldType, id: string): Record<string, unknown> {
  switch (type) {
    case "text":
      return { label: "Text field", width: "full", placeholder: "Enter text" };
    case "longText":
      return { label: "Long text", width: "full", placeholder: "Enter longer text" };
    case "email":
      return { label: "Email", width: "full", placeholder: "email@example.com" };
    case "phone":
      return { label: "Phone", width: "full", placeholder: "+1234567890" };
    case "number":
      return { label: "Number", width: "full", placeholder: "0" };
    case "date":
      return { label: "Date", required: false, includeExpiry: false };
    case "dropdown":
    case "radio":
      return {
        label: "Question",
        required: false,
        options: [
          { id: `${id}-1`, label: "Option 1" },
          { id: `${id}-2`, label: "Option 2" },
        ],
      };
    case "checkboxes":
      return {
        label: "Checkbox group",
        items: [
          { id: `${id}-1`, label: "Option 1" },
          { id: `${id}-2`, label: "Option 2" },
        ],
        columns: 2,
      };
    case "skillMatrix":
      return {
        columns: 3,
        label: "Skill Matrix",
        groups: [
          {
            id: `${id}-group-1`,
            name: "Group 1",
            skills: [
              { id: `${id}-g1-s1`, label: "Skill 1" },
              { id: `${id}-g1-s2`, label: "Skill 2" },
            ],
          },
        ],
      };
    case "signature":
      return { label: "Signature", includeFullName: true, includeDate: true };
    case "fileUpload":
      return { label: "File upload", required: false, acceptedTypes: "any" };
    case "image":
      return { label: "Image", required: false, placeholder: "Upload image", accept: "image/*" };
    case "price":
      return { label: "Price", required: false, placeholder: "0.00", currency: "ZAR", min: undefined, max: undefined };
    case "sectionHeading":
      return { heading: "Section Heading", showDivider: true };
    case "paragraph":
      return { content: "Paragraph text" };
    case "divider":
      return { style: "solid" as const };
    case "terms":
      return { content: "Terms and conditions...", requireAgreement: true, agreementLabel: "I agree" };
    default:
      return { label: "Field" };
  }
}

const GRID_COLS = 12;

function getFieldLayout(field: FormField): FieldLayout {
  const L = (field as { layout?: FieldLayout }).layout;
  if (L && typeof L.row === "number" && typeof L.colSpan === "number") {
    return { row: Math.max(0, L.row), colSpan: Math.min(GRID_COLS, Math.max(1, L.colSpan)) };
  }
  return { row: 0, colSpan: GRID_COLS };
}

type FieldPlacement = { field: FormField; row: number; colStart: number; colSpan: number };

/** Flow fields in array order into 12-col rows; assign row and colStart. */
function computePlacements(fields: FormField[]): FieldPlacement[] {
  const placements: FieldPlacement[] = [];
  let currentRow = 0;
  let colStart = 0;
  for (const field of fields) {
    const { colSpan } = getFieldLayout(field);
    if (colStart + colSpan > GRID_COLS) {
      currentRow++;
      colStart = 0;
    }
    placements.push({ field, row: currentRow, colStart, colSpan });
    colStart += colSpan;
  }
  return placements;
}

/** For a new field inserted after insertAfterIndex, compute layout so it sits next to existing or on new row. */
function computeLayoutForNewField(fields: FormField[], insertAfterIndex: number, defaultColSpan = 6): FieldLayout {
  if (fields.length === 0) return { row: 0, colSpan: defaultColSpan };
  const placements = computePlacements(fields);
  const prev = placements[insertAfterIndex];
  if (!prev) return { row: 0, colSpan: defaultColSpan };
  const endCol = prev.colStart + prev.colSpan;
  const remaining = GRID_COLS - endCol;
  if (remaining >= 1) {
    return { row: prev.row, colSpan: Math.min(defaultColSpan, remaining) };
  }
  return { row: prev.row + 1, colSpan: GRID_COLS };
}

function createField(type: FormFieldType, layout?: FieldLayout): FormField {
  const id = `${type}-${Date.now()}`;
  const config = getDefaultConfig(type, id) as FormField["config"];
  return { id, type, config, ...(layout && { layout }) } as FormField;
}

function PaletteItem({ type, label, icon }: { type: FormFieldType; label: string; icon: React.ReactNode }) {
  const id = `${PALETTE_PREFIX}${type}`;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id,
    data: { fromPalette: true, fieldType: type },
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        "flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-foreground cursor-grab active:cursor-grabbing hover:border-primary/50 hover:bg-primary/5 transition-colors w-full",
        isDragging && "opacity-50"
      )}
    >
      <span className="text-muted-foreground shrink-0">{icon}</span>
      <span className="text-xs text-foreground">{label}</span>
    </div>
  );
}

function FieldRow({
  placement,
  isSelected,
  onSelect,
  onRemove,
  onResize,
  isRecentlySaved,
}: {
  placement: FieldPlacement;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onResize: (fieldId: string, colSpan: number) => void;
  isRecentlySaved?: boolean;
}) {
  const { field, row, colStart, colSpan } = placement;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: field.id });
  const style = transform ? { transform: CSS.Transform.toString(transform), transition } : undefined;
  const layout = getFieldLayout(field);
  const rowSpan = (layout as { rowSpan?: number }).rowSpan;

  const label = (field as { config?: { label?: string; heading?: string; content?: string } }).config?.label
    ?? (field as { config?: { heading?: string } }).config?.heading
    ?? (field as { config?: { content?: string } }).config?.content
    ?? field.type;

  const handleRef = useRef<HTMLDivElement>(null);
  const onResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startSpan = colSpan;
    const onMove = (ev: MouseEvent) => {
      const gridEl = (handleRef.current?.closest(".form-builder-grid") as HTMLElement) | null;
      if (!gridEl) return;
      const rect = gridEl.getBoundingClientRect();
      const colWidth = rect.width / GRID_COLS;
      const deltaCols = (ev.clientX - startX) / colWidth;
      const newSpan = Math.round(startSpan + deltaCols);
      onResize(field.id, Math.min(GRID_COLS, Math.max(1, newSpan)));
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "h-11 flex items-center gap-2 rounded-md border border-border bg-card px-3 group min-w-0 overflow-hidden cursor-pointer hover:border-primary/50 transition-colors relative",
        isSelected ? "border-primary ring-1 ring-primary/50" : "border-border",
        isRecentlySaved && "border-amber-500 ring-1 ring-amber-400/60",
        isDragging && "opacity-50 shadow-md z-10"
      )}
      onClick={onSelect}
    >
      <button
        type="button"
        className="touch-none cursor-grab active:cursor-grabbing p-0.5 text-muted-foreground hover:text-foreground shrink-0"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="shrink-0 text-muted-foreground">{getFieldTypeIcon(field.type)}</span>
      <span className="text-sm font-medium text-foreground truncate flex-1 min-w-0">
        {String(label).slice(0, 40)}
        {String(label).length > 40 ? "…" : ""}
      </span>
      <div className="relative min-w-[88px] flex justify-end items-center shrink-0 pr-1">
        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground group-hover:opacity-0 transition-opacity pointer-events-none">
          {getSpanBadgeLabel(colSpan, rowSpan)}
        </span>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          aria-label="Remove field"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        <div
          ref={handleRef}
          role="slider"
          aria-label="Resize width"
          aria-valuemin={1}
          aria-valuemax={GRID_COLS}
          aria-valuenow={colSpan}
          onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e); }}
          className="w-6 h-7 flex items-center justify-center cursor-col-resize text-muted-foreground hover:text-primary rounded"
        >
          <PanelRight className="h-4 w-4" />
        </div>
        </div>
      </div>
    </div>
  );
}

function CanvasDropZone({
  canvasId,
  form,
  selectedFieldId,
  sortableFieldIds,
  onSelectField,
  onRemoveField,
  onResizeField,
  onFormNameChange,
  isPaletteDragging,
  dropOverId,
  recentlySavedFieldId,
}: {
  canvasId: string;
  form: FormDefinition;
  selectedFieldId: string | null;
  sortableFieldIds: string[];
  onSelectField: (id: string) => void;
  onRemoveField: (id: string) => void;
  onResizeField: (fieldId: string, colSpan: number) => void;
  onFormNameChange: (name: string) => void;
  isPaletteDragging: boolean;
  dropOverId: string | null;
  recentlySavedFieldId?: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: canvasId });
  const placements = useMemo(() => computePlacements(form.fields), [form.fields]);
  const maxRow = placements.length ? Math.max(...placements.map((p) => p.row)) : 0;
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(form.name);
  const showDropIndicator = (isOver || dropOverId !== null) && !!dropOverId;
  const showGoldBorder = isPaletteDragging && (isOver || dropOverId !== null);
  const showEmptyDropHint = form.fields.length === 0 && isOver;

  useEffect(() => {
    setTitleValue(form.name);
  }, [form.name]);

  return (
    <div ref={setNodeRef} className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="shrink-0 px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          {editingTitle ? (
            <Input
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={() => {
                setEditingTitle(false);
                if (titleValue.trim()) onFormNameChange(titleValue.trim());
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setEditingTitle(false);
                  if (titleValue.trim()) onFormNameChange(titleValue.trim());
                }
              }}
              className="text-lg font-semibold h-9 flex-1 max-w-md"
              autoFocus
            />
          ) : (
            <>
              <h2 className="text-lg font-semibold text-foreground">{form.name}</h2>
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted/50"
                aria-label="Edit form title"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Drag components from the left panel to build your form.
        </p>
      </div>
      <div className="flex-1 overflow-auto p-4">
        <SortableContext items={sortableFieldIds} strategy={verticalListSortingStrategy}>
          <div
            className={cn(
              "form-builder-grid min-h-[200px] rounded-[var(--radius)] border-2 border-dashed p-4 transition-colors relative",
              "grid grid-cols-12 gap-1.5 auto-rows-min",
              "form-builder-ghost",
              showGoldBorder
                ? "border-amber-500/80 bg-amber-500/5 border-2"
                : isOver && !showGoldBorder
                ? "border-primary bg-primary/5"
                : "border-border",
              form.fields.length === 0 && "flex items-center justify-center content-start"
            )}
            style={{
              gridTemplateRows: form.fields.length ? `repeat(${maxRow + 1}, minmax(44px, 44px))` : undefined,
            }}
          >
            {form.fields.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
                <div
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-[var(--radius)] border-2 border-dashed px-8 py-10",
                    showEmptyDropHint ? "border-amber-500 bg-amber-500/5 text-amber-800" : "border-border/70 bg-muted/40"
                  )}
                >
                  <Plus className="h-6 w-6 text-amber-500" />
                  <p className="font-medium">
                    {showEmptyDropHint ? "Drop to add field" : "Drag a field from the left and drop it here"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Use the resize handle later to adjust width (1–12 columns).
                  </p>
                </div>
              </div>
            ) : (
              placements.map((placement) => (
                <div
                  key={placement.field.id}
                  style={{
                    gridRow: placement.row + 1,
                    gridColumn: `${placement.colStart + 1} / span ${placement.colSpan}`,
                  }}
                  className="relative"
                >
                  {showDropIndicator && dropOverId === placement.field.id && (
                    <div
                      className="absolute left-0 right-0 -top-1 h-0.5 bg-amber-500 rounded-full z-10 shadow-sm animate-pulse"
                      aria-hidden
                    />
                  )}
                  <FieldRow
                    placement={placement}
                    isSelected={selectedFieldId === placement.field.id}
                    isRecentlySaved={recentlySavedFieldId === placement.field.id}
                    onSelect={() => onSelectField(placement.field.id)}
                    onRemove={() => onRemoveField(placement.field.id)}
                    onResize={onResizeField}
                  />
                </div>
              ))
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}

function FormattingToolbar({
  formatting,
  onChange,
  size = "label",
}: {
  formatting: TextFormatting | undefined;
  onChange: (f: TextFormatting) => void;
  size?: "label" | "heading";
}) {
  const fmt = formatting ?? {};
  const toggle = (key: keyof TextFormatting, value: unknown) => {
    onChange({ ...fmt, [key]: value });
  };
  const sizes: { value: FontSize; label: string }[] =
    size === "heading"
      ? [
          { value: "sm", label: "Small label" },
          { value: "md", label: "Normal heading" },
          { value: "lg", label: "Large heading" },
          { value: "xl", label: "Extra large" },
        ]
      : [
          { value: "sm", label: "Small" },
          { value: "md", label: "Normal" },
          { value: "lg", label: "Large" },
          { value: "xl", label: "Extra large" },
        ];
  return (
    <div className="flex flex-wrap items-center gap-0.5 p-1 rounded-md border border-border bg-muted/30">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-7 w-7", fmt.bold && "bg-muted")}
        onClick={() => toggle("bold", !fmt.bold)}
        aria-label="Bold"
      >
        <Bold className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-7 w-7", fmt.italic && "bg-muted")}
        onClick={() => toggle("italic", !fmt.italic)}
        aria-label="Italic"
      >
        <Italic className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-7 w-7", fmt.underline && "bg-muted")}
        onClick={() => toggle("underline", !fmt.underline)}
        aria-label="Underline"
      >
        <Underline className="h-3.5 w-3.5" />
      </Button>
      <select
        className="h-7 rounded border border-border bg-background text-xs px-1.5 min-w-[70px]"
        value={fmt.size ?? "md"}
        onChange={(e) => toggle("size", e.target.value as FontSize)}
      >
        {sizes.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-7 w-7", fmt.align === "left" && "bg-muted")}
        onClick={() => toggle("align", "left")}
        aria-label="Align left"
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-7 w-7", fmt.align === "center" && "bg-muted")}
        onClick={() => toggle("align", "center")}
        aria-label="Align center"
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-7 w-7", fmt.align === "right" && "bg-muted")}
        onClick={() => toggle("align", "right")}
        aria-label="Align right"
      >
        <AlignRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

interface PropertiesPanelProps {
  field: FormField;
  draftColSpan: number;
  onUpdateDraft: (updates: Record<string, unknown>) => void;
  onUpdateColSpan: (colSpan: number) => void;
  onSave: () => void;
  onCancel: () => void;
  columnTemplateId?: string;
  templates: ColumnTemplate[];
}

function PropertiesPanel({
  field,
  draftColSpan,
  onUpdateDraft,
  onUpdateColSpan,
  onSave,
  onCancel,
  columnTemplateId,
  templates,
}: PropertiesPanelProps) {
  const cfg = field.config as Record<string, unknown>;
  const draft = cfg as any;

  const fieldTypeLabel = FIELD_PALETTE.find((p) => p.type === field.type)?.label ?? field.type;
  const isLabeled = ["text", "longText", "number", "email", "phone", "date", "dropdown", "radio", "checkboxes", "fileUpload", "image", "price", "signature", "skillMatrix"].includes(field.type);
  const isSectionHeading = field.type === "sectionHeading";
  const isParagraphOrTerms = field.type === "paragraph" || field.type === "terms";
  const showWidth = !["divider", "sectionHeading"].includes(field.type);
  const canMapToCandidate =
    ["text", "longText", "number", "email", "phone", "date", "dropdown", "radio", "checkboxes", "price"].includes(
      field.type,
    );

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-8rem)]">
      <div className="shrink-0 flex items-center justify-between gap-2 pb-3 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-muted-foreground shrink-0">{getFieldTypeIcon(field.type)}</span>
          <h3 className="font-medium text-sm text-foreground truncate">Editing {fieldTypeLabel}</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel} className="rounded-[var(--radius)] shrink-0" aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-5 px-1">
        {isLabeled && (
          <>
            <div className="space-y-2">
              <Label>Label</Label>
              <FormattingToolbar
                formatting={draft.labelFormatting as TextFormatting | undefined}
                onChange={(f) => onUpdateDraft({ labelFormatting: f })}
              />
              <Input
                value={String(draft.label ?? "")}
                onChange={(e) => onUpdateDraft({ label: e.target.value })}
                placeholder="Field label"
                className="mt-1"
              />
            </div>
            {field.type !== "divider" && (
              <div className="space-y-2">
                <Label>Helper text</Label>
                <Input
                  value={String((draft as { helperText?: string }).helperText ?? "")}
                  onChange={(e) => onUpdateDraft({ helperText: e.target.value })}
                  placeholder="Add a hint to help the person answer this correctly"
                  className="text-sm"
                />
              </div>
            )}
            {!["sectionHeading", "paragraph", "divider", "terms"].includes(field.type) && (
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
                <div>
                  <Label className="text-sm font-medium">Required field</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Cannot submit without answering</p>
                </div>
                <Switch
                  checked={Boolean(draft.required)}
                  onCheckedChange={(c) => onUpdateDraft({ required: !!c })}
                />
              </div>
            )}

            {canMapToCandidate && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Map to profile field (optional)</Label>
                  <Select
                    value={
                      (draft as { candidateFieldKey?: string }).candidateFieldKey ??
                      "__not_mapped__"
                    }
                    onValueChange={(val) =>
                      onUpdateDraft({
                        candidateFieldKey:
                          val === "__not_mapped__" ? undefined : (val as string),
                      })
                    }
                  >
                    <SelectTrigger className="w-full h-9">
                      <SelectValue placeholder="Not mapped (keep as form-only)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__not_mapped__">Not mapped</SelectItem>
                      {CANDIDATE_FIELD_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    When a submission is applied to a candidate profile, this answer updates the selected field.
                  </p>
                </div>

                {columnTemplateId && (
                  <div className="space-y-2">
                    <Label>Templet column (optional)</Label>
                    <Select
                      value={
                        (draft as { columnKey?: string }).columnKey ?? "__no_templet_column__"
                      }
                      onValueChange={(val) =>
                        onUpdateDraft({
                          columnKey:
                            val === "__no_templet_column__" ? undefined : (val as string),
                        })
                      }
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue placeholder="Not linked to a templet column" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__no_templet_column__">No templet column</SelectItem>
                        {templates
                          .find((t) => t.id === columnTemplateId)
                          ?.fields.map((col) => (
                            <SelectItem key={col} value={col}>
                              {col}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground">
                      Use this to keep column names consistent across forms and CSV imports.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {showWidth && (
          <div className="space-y-2">
            <Label>Width</Label>
            <div className="flex gap-2">
              {([3, 6, 12] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onUpdateColSpan(cols)}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center rounded-lg border-2 p-2 transition-colors",
                    draftColSpan === cols
                      ? "border-amber-500 bg-amber-500/10 text-foreground"
                      : "border-border hover:border-muted-foreground/50",
                  )}
                >
                  <div className="w-full flex justify-center gap-0.5 mb-1">
                    <div
                      className={cn(
                        "rounded-sm bg-current opacity-60",
                        cols === 3 && "w-1/4 h-2",
                        cols === 6 && "w-1/2 h-2",
                        cols === 12 && "w-full h-2",
                      )}
                    />
                  </div>
                  <span className="text-[10px] font-medium">
                    {cols === 3 ? "Quarter" : cols === 6 ? "Half" : "Full"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {(field.type === "text" || field.type === "longText" || field.type === "email" || field.type === "phone" || field.type === "number") && (
          <div className="space-y-2">
            <Label>Placeholder</Label>
            <Input
              value={String(draft.placeholder ?? "")}
              onChange={(e) => onUpdateDraft({ placeholder: e.target.value })}
              placeholder="Placeholder"
            />
          </div>
        )}

        {(field.type === "radio" || field.type === "dropdown") && (
          <div className="space-y-2">
            <Label>Answer choices</Label>
            <OptionsListEditor
              options={(draft.options as { id: string; label: string }[]) ?? []}
              onChange={(options) => onUpdateDraft({ options })}
            />
          </div>
        )}

        {field.type === "radio" && (
          <div className="space-y-2">
            <Label>How options are arranged</Label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onUpdateDraft({ layout: "vertical" })}
                className={cn(
                  "flex-1 rounded-lg border-2 p-2 text-xs font-medium",
                  ((draft as { layout?: string }).layout ?? "vertical") === "vertical"
                    ? "border-amber-500 bg-amber-500/10"
                    : "border-border",
                )}
              >
                Vertical stacked
              </button>
              <button
                type="button"
                onClick={() => onUpdateDraft({ layout: "horizontal" })}
                className={cn(
                  "flex-1 rounded-lg border-2 p-2 text-xs font-medium",
                  (draft as { layout?: string }).layout === "horizontal"
                    ? "border-amber-500 bg-amber-500/10"
                    : "border-border",
                )}
              >
                Horizontal side by side
              </button>
            </div>
          </div>
        )}

        {field.type === "checkboxes" && (
          <>
            <div className="space-y-2">
              <Label>Answer choices</Label>
              <CheckboxOptionsEditor
                items={(draft.items as { id: string; label: string }[]) ?? []}
                onChange={(items) => onUpdateDraft({ items })}
              />
            </div>
            <div className="space-y-2">
              <Label>How options are arranged</Label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateDraft({ columns: 1 })}
                  className={cn("flex-1 rounded-lg border-2 p-2 text-xs font-medium", (draft.columns ?? 2) === 1 ? "border-amber-500 bg-amber-500/10" : "border-border")}
                >
                  Vertical stacked
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateDraft({ columns: 2 })}
                  className={cn("flex-1 rounded-lg border-2 p-2 text-xs font-medium", (draft.columns ?? 2) === 2 ? "border-amber-500 bg-amber-500/10" : "border-border")}
                >
                  Horizontal side by side
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Minimum choices required</Label>
              <Input
                type="number"
                min={0}
                value={String((draft as { minSelections?: number }).minSelections ?? 0)}
                onChange={(e) => onUpdateDraft({ minSelections: Math.max(0, parseInt(e.target.value, 10) || 0) })}
              />
            </div>
          </>
        )}

        {field.type === "sectionHeading" && (
          <>
            <div className="space-y-2">
              <Label>Heading</Label>
              <FormattingToolbar
                formatting={draft.headingFormatting as TextFormatting | undefined}
                onChange={(f) => onUpdateDraft({ headingFormatting: f })}
                size="heading"
              />
              <Input
                value={String(draft.heading ?? "")}
                onChange={(e) => onUpdateDraft({ heading: e.target.value })}
                placeholder="Section heading"
                className="mt-1"
              />
            </div>
            <div className="space-y-2">
              <Label>Style</Label>
              <div className="flex gap-2">
                {(["md", "lg", "sm"] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onUpdateDraft({ headingStyle: style })}
                    className={cn(
                      "flex-1 rounded-lg border-2 p-2 text-xs",
                      (draft as { headingStyle?: string }).headingStyle === style ? "border-amber-500 bg-amber-500/10" : "border-border"
                    )}
                  >
                    {style === "sm" ? "Small label" : style === "lg" ? "Large heading" : "Normal heading"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
              <Label className="text-sm font-medium">Show divider below heading</Label>
              <Switch
                checked={Boolean((draft as { showDivider?: boolean }).showDivider)}
                onCheckedChange={(c) => onUpdateDraft({ showDivider: !!c })}
              />
            </div>
            <div className="space-y-2">
              <Label>Subheading (optional)</Label>
              <Input
                value={String((draft as { subheading?: string }).subheading ?? "")}
                onChange={(e) => onUpdateDraft({ subheading: e.target.value })}
                placeholder="Optional subheading below the heading"
              />
            </div>
          </>
        )}

        {(field.type === "fileUpload" || field.type === "image") && (
          <>
            <div className="space-y-2">
              <Label>Accepted file types</Label>
              <div className="flex flex-wrap gap-2">
                {field.type === "fileUpload" &&
                  (["pdf", "images", "word", "any"] as const).map((t) => (
                    <label key={t} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={draft.acceptedTypes === t}
                        onCheckedChange={(c) =>
                  onUpdateDraft({
                            acceptedTypes: c ? t : undefined,
                          })
                        }
                      />
                      {t === "pdf"
                        ? "PDF"
                        : t === "images"
                        ? "Images"
                        : t === "word"
                        ? "Word documents"
                        : "Any file"}
                    </label>
                  ))}
                {field.type === "image" && (
                  <p className="text-xs text-muted-foreground">Images only (JPG, PNG, GIF, etc.)</p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Max file size</Label>
              <select
                className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
                value={String((draft as { maxFileSize?: string }).maxFileSize ?? "10")}
                onChange={(e) => onUpdateDraft({ maxFileSize: e.target.value })}
              >
                <option value="1">1 MB</option>
                <option value="5">5 MB</option>
                <option value="10">10 MB</option>
                <option value="25">25 MB</option>
                <option value="0">No limit</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
              <Label className="text-sm font-medium">Allow multiple files</Label>
              <Switch
                checked={Boolean((draft as { allowMultiple?: boolean }).allowMultiple)}
                onCheckedChange={(c) => onUpdateDraft({ allowMultiple: !!c })}
              />
            </div>
          </>
        )}

        {field.type === "signature" && (
          <>
            <div className="space-y-2">
              <Label>Canvas size</Label>
              <div className="flex gap-2">
                {(["small", "medium", "large"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateDraft({ signatureSize: sz })}
                    className={cn(
                      "flex-1 rounded-lg border-2 p-2 text-xs capitalize",
                      (draft as { signatureSize?: string }).signatureSize === sz ? "border-amber-500 bg-amber-500/10" : "border-border"
                    )}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
              <Label className="text-sm font-medium">Include date below signature</Label>
              <Switch
                checked={Boolean(draft.includeDate)}
                onCheckedChange={(c) => onUpdateDraft({ includeDate: !!c })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
              <Label className="text-sm font-medium">Include full name line above</Label>
              <Switch
                checked={Boolean(draft.includeFullName)}
                onCheckedChange={(c) => onUpdateDraft({ includeFullName: !!c })}
              />
            </div>
          </>
        )}

        {field.type === "skillMatrix" && (
          <div className="space-y-4">
            <SkillMatrixEditor
              groups={(draft.groups as { id: string; name: string; skills: { id: string; label: string }[] }[]) ?? []}
              onChange={(groups) => onUpdateDraft({ groups })}
              fieldId={field.id}
            />
            <div className="space-y-2">
              <Label>Number of columns</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => onUpdateDraft({ columns: cols })}
                    className={cn(
                      "flex-1 rounded-lg border-2 p-2 text-xs font-medium",
                      ((draft as { columns?: number }).columns ?? 3) === cols
                        ? "border-amber-500 bg-amber-500/10"
                        : "border-border",
                    )}
                  >
                    {cols} column{cols > 1 ? "s" : ""}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {field.type === "terms" && (
          <>
            <div className="space-y-2">
              <Label>Terms content</Label>
              <Textarea
                value={String(draft.content ?? "")}
                onChange={(e) => onUpdateDraft({ content: e.target.value })}
                placeholder="Terms and conditions..."
                rows={6}
                className="resize-y"
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
              <Label className="text-sm font-medium">Must tick to submit</Label>
              <Switch
                checked={Boolean(draft.requireAgreement)}
                onCheckedChange={(c) => onUpdateDraft({ requireAgreement: !!c })}
              />
            </div>
            <div className="space-y-2">
              <Label>Agreement label</Label>
              <Input
                value={String(draft.agreementLabel ?? "I have read and agree to these terms")}
                onChange={(e) => onUpdateDraft({ agreementLabel: e.target.value })}
                placeholder="I have read and agree to these terms"
              />
            </div>
          </>
        )}

        {field.type === "paragraph" && (
          <>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                value={String(draft.content ?? "")}
                onChange={(e) => onUpdateDraft({ content: e.target.value })}
                placeholder="Paragraph text"
                rows={5}
                className="resize-y"
              />
            </div>
            <div className="space-y-2">
              <Label>Text alignment</Label>
              <div className="flex gap-2">
                {(["left", "center", "right"] as const).map((align) => (
                  <Button
                    key={align}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn((draft.formatting as TextFormatting)?.align === align && "border-amber-500 bg-amber-500/10")}
                    onClick={() => onUpdateDraft({ formatting: { ...(draft.formatting as TextFormatting), align } })}
                  >
                    {align === "left" ? <AlignLeft className="h-3.5 w-3.5" /> : align === "center" ? <AlignCenter className="h-3.5 w-3.5" /> : <AlignRight className="h-3.5 w-3.5" />}
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}

        {field.type === "date" && (
          <>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 bg-muted/20">
              <Label className="text-sm font-medium">Include expiry date</Label>
              <Switch
                checked={Boolean(draft.includeExpiry)}
                onCheckedChange={(c) => onUpdateDraft({ includeExpiry: !!c })}
              />
            </div>
            <div className="space-y-2">
              <Label>Date format</Label>
              <select
                className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
                value={String((draft as { dateFormat?: string }).dateFormat ?? "YYYY-MM-DD")}
                onChange={(e) => onUpdateDraft({ dateFormat: e.target.value })}
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </>
        )}

        {field.type === "divider" && (
          <>
            <div className="space-y-2">
              <Label>Style</Label>
              <div className="flex gap-2">
                {(["solid", "dashed", "double"] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onUpdateDraft({ style })}
                    className={cn(
                      "flex-1 rounded-lg border-2 p-2 text-xs font-medium capitalize",
                      ((draft as { style?: string }).style ?? "solid") === style
                        ? "border-amber-500 bg-amber-500/10"
                        : "border-border",
                    )}
                  >
                    {style === "solid"
                      ? "Solid line"
                      : style === "dashed"
                      ? "Dashed line"
                      : "Double line"}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Label (optional)</Label>
              <Input
                value={String((draft as { label?: string }).label ?? "")}
                onChange={(e) => onUpdateDraft({ label: e.target.value })}
                placeholder="e.g. FOR OFFICE USE ONLY"
              />
            </div>
          </>
        )}

        {(field.type === "price" || field.type === "number") && (
          <>
            <div className="space-y-2">
              <Label>{field.type === "price" ? "Currency" : "Unit label"}</Label>
              <Input
                value={String(field.type === "price" ? (draft.currency ?? "ZAR") : (draft as { unitLabel?: string }).unitLabel ?? "")}
                onChange={(e) => onUpdateDraft(field.type === "price" ? { currency: e.target.value } : { unitLabel: e.target.value })}
                placeholder={field.type === "price" ? "ZAR" : "e.g. kg"}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Minimum</Label>
                <Input
                  type="number"
                  value={draft.min === undefined ? "" : String(draft.min)}
                  onChange={(e) => onUpdateDraft({ min: e.target.value === "" ? undefined : Number(e.target.value) })}
                  placeholder="Min"
                />
              </div>
              <div className="space-y-2">
                <Label>Maximum</Label>
                <Input
                  type="number"
                  value={draft.max === undefined ? "" : String(draft.max)}
                  onChange={(e) => onUpdateDraft({ max: e.target.value === "" ? undefined : Number(e.target.value) })}
                  placeholder="Max"
                />
              </div>
            </div>
          </>
        )}

        {(field.type === "image" || field.type === "price") && (
          <div className="space-y-2">
            <Label>Placeholder</Label>
            <Input
              value={String(draft.placeholder ?? "")}
              onChange={(e) => onUpdateDraft({ placeholder: e.target.value })}
              placeholder="Placeholder"
            />
          </div>
        )}
      </div>

      <div className="shrink-0 flex gap-2 pt-4 border-t border-border mt-4">
        <Button variant="outline" className="flex-1 rounded-[var(--radius)]" onClick={onCancel}>
          Cancel
        </Button>
        <Button className="flex-1 rounded-[var(--radius)] gradient-gold text-primary-foreground shadow-gold" onClick={onSave}>
          Save
        </Button>
      </div>
    </div>
  );
}

function OptionsListEditor({
  options,
  onChange,
}: {
  options: { id: string; label: string }[];
  onChange: (options: { id: string; label: string }[]) => void;
}) {
  const add = () => {
    onChange([...options, { id: `opt-${Date.now()}`, label: `Option ${options.length + 1}` }]);
  };
  const remove = (id: string) => {
    onChange(options.filter((o) => o.id !== id));
  };
  const update = (id: string, label: string) => {
    onChange(options.map((o) => (o.id === id ? { ...o, label } : o)));
  };

  return (
    <div className="space-y-2">
      {options.map((opt, i) => (
        <div key={opt.id} className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
          <Input
            value={opt.label}
            onChange={(e) => update(opt.id, e.target.value)}
            placeholder={`Option ${i + 1}`}
            className="flex-1"
          />
          <Button type="button" variant="ghost" size="icon" className="shrink-0 text-destructive hover:text-destructive" onClick={() => remove(opt.id)} aria-label="Remove">
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-full gap-1" onClick={add}>
        <Plus className="h-3.5 w-3.5" />
        Add another choice
      </Button>
    </div>
  );
}

function CheckboxOptionsEditor({
  items,
  onChange,
}: {
  items: { id: string; label: string }[];
  onChange: (items: { id: string; label: string }[]) => void;
}) {
  const add = () => {
    onChange([...items, { id: `item-${Date.now()}`, label: `Option ${items.length + 1}` }]);
  };
  const remove = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
  };
  const update = (id: string, label: string) => {
    onChange(items.map((o) => (o.id === id ? { ...o, label } : o)));
  };

  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={item.id} className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
          <Input
            value={item.label}
            onChange={(e) => update(item.id, e.target.value)}
            placeholder={`Option ${i + 1}`}
            className="flex-1"
          />
          <Button type="button" variant="ghost" size="icon" className="shrink-0 text-destructive hover:text-destructive" onClick={() => remove(item.id)} aria-label="Remove">
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-full gap-1" onClick={add}>
        <Plus className="h-3.5 w-3.5" />
        Add another choice
      </Button>
    </div>
  );
}

function SkillMatrixEditor({
  groups,
  onChange,
  fieldId,
}: {
  groups: { id: string; name: string; skills: { id: string; label: string }[] }[];
  onChange: (groups: { id: string; name: string; skills: { id: string; label: string }[] }[]) => void;
  fieldId: string;
}) {
  const addGroup = () => {
    onChange([...groups, { id: `group-${Date.now()}`, name: "New category", skills: [] }]);
  };
  const addSkill = (groupId: string) => {
    onChange(
      groups.map((x) =>
        x.id === groupId ? { ...x, skills: [...x.skills, { id: `skill-${Date.now()}`, label: "New skill" }] } : x
      )
    );
  };
  const removeGroup = (groupId: string) => {
    onChange(groups.filter((x) => x.id !== groupId));
  };
  const removeSkill = (groupId: string, skillId: string) => {
    onChange(
      groups.map((x) =>
        x.id === groupId ? { ...x, skills: x.skills.filter((s) => s.id !== skillId) } : x
      )
    );
  };
  const updateGroupName = (groupId: string, name: string) => {
    onChange(groups.map((x) => (x.id === groupId ? { ...x, name } : x)));
  };
  const updateSkillLabel = (groupId: string, skillId: string, label: string) => {
    onChange(
      groups.map((x) =>
        x.id === groupId ? { ...x, skills: x.skills.map((s) => (s.id === skillId ? { ...s, label } : s)) } : x
      )
    );
  };

  return (
    <div className="space-y-4">
      <Label>Skill categories</Label>
      {groups.map((g) => (
        <div key={g.id} className="rounded-lg border border-border p-3 space-y-2">
          <div className="flex items-center gap-2">
            <Input
              value={g.name}
              onChange={(e) => updateGroupName(g.id, e.target.value)}
              placeholder="Category name"
              className="flex-1"
            />
            <Button type="button" variant="ghost" size="icon" className="text-destructive shrink-0" onClick={() => removeGroup(g.id)} aria-label="Remove group">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="pl-2 space-y-1.5">
            {g.skills.map((s) => (
              <div key={s.id} className="flex items-center gap-2">
                <Input
                  value={s.label}
                  onChange={(e) => updateSkillLabel(g.id, s.id, e.target.value)}
                  placeholder="Skill"
                  className="flex-1 text-sm"
                />
                <Button type="button" variant="ghost" size="icon" className="text-destructive shrink-0" onClick={() => removeSkill(g.id, s.id)} aria-label="Remove">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="w-full gap-1" onClick={() => addSkill(g.id)}>
              <Plus className="h-3.5 w-3.5" />
              Add skill
            </Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-full gap-1" onClick={addGroup}>
        <Plus className="h-3.5 w-3.5" />
        Add skill category
      </Button>
    </div>
  );
}

function LivePreviewPanel({
  form,
  fields,
  previewMode,
}: {
  form: FormDefinition;
  fields: FormField[];
  previewMode: PreviewMode;
}) {
  const placements = useMemo(() => computePlacements(fields), [fields]);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string | string[] | boolean>>({});

  const handleChange = (fieldId: string, value: string | string[] | boolean) => {
    setPreviewAnswers((prev) => ({ ...prev, [fieldId]: value }));
  };

  const gridContent = (
    <div className="grid grid-cols-12 gap-3 w-full min-w-0 mt-4">
      {placements.map(({ field, colStart, colSpan }) => (
        <div
          key={field.id}
          className="min-w-0 overflow-hidden space-y-1"
          style={{ gridColumn: `${colStart + 1} / span ${colSpan}` }}
        >
          <FormFieldRenderer
            field={field}
            mode="preview"
            value={previewAnswers[field.id]}
            onChange={(val) => handleChange(field.id, val)}
          />
        </div>
      ))}
    </div>
  );

  if (previewMode === "mobile") {
    return (
      <div className="h-full flex flex-col bg-background/60">
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex items-start justify-center">
          <div className="rounded-[2.5rem] border-[10px] border-gray-800 bg-gray-900 p-2 shadow-xl w-[390px] min-h-[640px] flex flex-col overflow-hidden">
            <div className="rounded-t-[1.75rem] bg-gray-800 h-8 flex items-center justify-center relative">
              <div className="absolute top-1 w-32 h-5 rounded-full bg-black" aria-hidden />
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden rounded-b-[1.75rem] bg-white mt-1 p-4 w-full max-w-full">
              <div className="w-[358px] mx-auto">
                <div className="bg-card border border-border rounded-xl shadow-card p-6 space-y-4">
                  <h2 className="font-bold text-lg text-foreground">{form.name}</h2>
                  {gridContent}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (previewMode === "tablet") {
    return (
      <div className="h-full flex flex-col bg-background/60">
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex items-start justify-center">
          <div className="rounded-[1.5rem] border-8 border-gray-700 bg-gray-800 p-3 shadow-xl w-[768px] min-h-[480px] flex flex-col">
            <div className="flex-1 overflow-auto rounded-lg bg-white p-6">
              <div className="w-full max-w-[720px] mx-auto">
                <div className="bg-card border border-border rounded-xl shadow-card p-6 space-y-4">
                  <h2 className="font-bold text-lg text-foreground">{form.name}</h2>
                  {gridContent}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Desktop preview inside side panel (used only for non-fullscreen contexts)
  return (
    <div className="h-full flex flex-col bg-background/60">
      <div className="flex-1 overflow-auto p-4">
        <div className="rounded-xl border border-border bg-card text-foreground shadow-sm p-6 space-y-4 min-h-[200px] w-full">
          <h2 className="font-bold text-lg">{form.name}</h2>
          {gridContent}
        </div>
      </div>
    </div>
  );
}

export default function FormBuilder() {
  const navigate = useNavigate();
  const params = useParams();
  const { getFormById, addForm, updateForm, templates } = useData();
  const [saving, setSaving] = useState(false);
  const location = useLocation();

  const initialForm: FormDefinition = useMemo(() => {
    if (params.id && params.id !== "new") {
      const existing = getFormById(params.id);
      if (existing) return { ...existing };
    }
    const searchParams = new URLSearchParams(location.search);
    const templetId = searchParams.get("templetId") ?? undefined;
    const templet = templetId
      ? templates.find((t) => t.id === templetId) ?? undefined
      : undefined;
    return {
      id: "new-form",
      name: templet ? `${templet.name} intake` : "Untitled Form",
      description: "",
      fields: [],
      status: "draft",
      lastEdited: new Date().toISOString().slice(0, 10),
      sectionsCount: 0,
      ...(templetId && { columnTemplateId: templetId }),
    };
  }, [params.id, getFormById, location.search, templates]);

  const [form, setForm] = useState<FormDefinition>(initialForm);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>("desktop");
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [savedFieldId, setSavedFieldId] = useState<string | null>(null);
  const [draftConfig, setDraftConfig] = useState<{
    fieldId: string;
    config: Record<string, unknown>;
    colSpan: number;
  } | null>(null);

  useEffect(() => {
    setForm(initialForm);
  }, [initialForm]);

  const isNewForm = form.id === "new-form";
  const selectedField = draftConfig
    ? form.fields.find((f) => f.id === draftConfig.fieldId) ?? null
    : null;
  const selectedFieldId = draftConfig?.fieldId ?? null;
  const isPaletteDragging = activeDragId !== null && String(activeDragId).startsWith(PALETTE_PREFIX);
  const canvasId = "canvas";

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    setOverId(event.over ? String(event.over.id) : null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    setOverId(null);

    if (!over) return;

    const activeId = String(active.id);
    const overIdStr = String(over.id);

    if (activeId.startsWith(PALETTE_PREFIX)) {
      const fieldType = activeId.replace(PALETTE_PREFIX, "") as FormFieldType;
      if (overIdStr === canvasId || form.fields.some((f) => f.id === overIdStr)) {
        const insertIndex = overIdStr === canvasId ? form.fields.length : form.fields.findIndex((f) => f.id === overIdStr);
        const fieldsBefore = form.fields.slice(0, insertIndex);
        const layout = insertIndex === 0
          ? { row: 0, colSpan: GRID_COLS } as FieldLayout
          : computeLayoutForNewField(fieldsBefore, fieldsBefore.length - 1);
        const newField = createField(fieldType, layout);
        setForm((prev) => ({
          ...prev,
          fields: [...prev.fields.slice(0, insertIndex), newField, ...prev.fields.slice(insertIndex)],
        }));
        setDraftConfig({ fieldId: newField.id, config: { ...(newField.config as Record<string, unknown>) }, colSpan: (newField.layout?.colSpan ?? GRID_COLS) });
      }
      return;
    }

    const oldIndex = form.fields.findIndex((f) => f.id === activeId);
    const newIndex = form.fields.findIndex((f) => f.id === overIdStr);
    if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
      setForm((prev) => ({
        ...prev,
        fields: arrayMove(prev.fields, oldIndex, newIndex),
      }));
    }
  };

  const updateFieldConfig = useCallback((fieldId: string, config: FormField["config"]) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.id === fieldId ? { ...f, config } : f)),
    }));
  }, []);

  const updateFieldLayout = useCallback((fieldId: string, colSpan: number) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => {
        if (f.id !== fieldId) return f;
        const current = getFieldLayout(f);
        return { ...f, layout: { row: current.row, colSpan: Math.min(GRID_COLS, Math.max(1, colSpan)) } };
      }),
    }));
  }, []);

  const handleSelectField = useCallback(
    (fieldId: string) => {
      const field = form.fields.find((f) => f.id === fieldId);
      if (!field) return;
      const layout = getFieldLayout(field as FormField);
      setDraftConfig({
        fieldId,
        config: { ...(field.config as Record<string, unknown>) },
        colSpan: layout.colSpan,
      });
    },
    [form.fields],
  );

  const handleDeselectField = useCallback(() => {
    setDraftConfig(null);
  }, []);

  const handleSaveField = useCallback(() => {
    if (!draftConfig) return;
    updateFieldConfig(draftConfig.fieldId, draftConfig.config as FormField["config"]);
    const currentField = form.fields.find((f) => f.id === draftConfig.fieldId);
    if (currentField) {
      const currentSpan = getFieldLayout(currentField as FormField).colSpan;
      if (draftConfig.colSpan !== currentSpan) {
        updateFieldLayout(draftConfig.fieldId, draftConfig.colSpan);
      }
    }
    setSavedFieldId(draftConfig.fieldId);
    toast({
      title: "Field updated",
      description: "Your changes have been saved.",
    });
    setTimeout(() => {
      setSavedFieldId((current) => (current === draftConfig.fieldId ? null : current));
    }, 600);
    setDraftConfig(null);
  }, [draftConfig, form.fields, updateFieldConfig, updateFieldLayout]);

  const removeField = (fieldId: string) => {
    setForm((prev) => ({ ...prev, fields: prev.fields.filter((f) => f.id !== fieldId) }));
    setDraftConfig((prev) => (prev && prev.fieldId === fieldId ? null : prev));
  };

  const handleSave = async () => {
    const sectionsCount = form.fields.filter((f) => f.type === "sectionHeading").length;
    const payload: FormDefinition = {
      ...form,
      lastEdited: new Date().toISOString().slice(0, 10),
      sectionsCount,
    };
    setSaving(true);
    try {
      if (isNewForm) {
        await addForm(payload);
        navigate("/forms");
      } else {
        await updateForm(form.id, payload);
        navigate("/forms");
      }
    } finally {
      setSaving(false);
    }
  };

  const sortableFieldIds = useMemo(() => form.fields.map((f) => f.id), [form.fields]);

  const handleFormNameChange = (name: string) => {
    setForm((prev) => ({ ...prev, name }));
  };

  const previewFields = useMemo(() => {
    if (!draftConfig) return form.fields;
    return form.fields.map((f) => {
      if (f.id !== draftConfig.fieldId) return f;
      return {
        ...f,
        config: draftConfig.config as FormField["config"],
        layout: { ...getFieldLayout(f as FormField), colSpan: draftConfig.colSpan },
      };
    });
  }, [form.fields, draftConfig]);

  const hasUnsavedDraft = useMemo(() => {
    if (!draftConfig) return false;
    const original = form.fields.find((f) => f.id === draftConfig.fieldId);
    if (!original) return false;
    const originalLayout = getFieldLayout(original);
    const originalColSpan = originalLayout.colSpan;
    const draftColSpan = draftConfig.colSpan ?? originalColSpan;
    const configEqual =
      JSON.stringify(original.config ?? null) === JSON.stringify(draftConfig.config ?? null);
    const colSpanEqual = originalColSpan === draftColSpan;
    return !(configEqual && colSpanEqual);
  }, [form.fields, draftConfig]);

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-3 bg-background shrink-0 rounded-t-[var(--radius)]">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => navigate("/forms")} aria-label="Back to forms" className="rounded-[var(--radius)] shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground truncate">{form.name}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant={previewOpen ? "secondary" : "outline"}
            size="sm"
            className="rounded-[var(--radius)] gap-1.5 border-border h-9"
            onClick={() => setPreviewOpen((v) => !v)}
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>
          <Button onClick={handleSave} disabled={saving} className="rounded-[var(--radius)] gradient-gold text-primary-foreground shadow-gold h-9">
            {saving ? "Saving…" : "Save form"}
          </Button>
        </div>
      </header>

      <section className="border-b border-border bg-muted/20 px-6 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Template destination &amp; templet
          </p>
          <p className="text-xs text-muted-foreground">
            Choose what this form should update and (optionally) which templet columns it reuses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={(form.destination?.primary as TemplatePrimaryDestination | undefined) ?? "person"}
            onValueChange={(val) =>
              setForm((prev) => ({
                ...prev,
                destination: {
                  ...(prev.destination ?? {}),
                  primary: val as TemplatePrimaryDestination,
                },
              }))
            }
          >
            <SelectTrigger className="h-8 w-40 text-xs rounded-[var(--radius)] border-border bg-background">
              <SelectValue placeholder="Destination" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="person">Person profile</SelectItem>
              <SelectItem value="organisation">Organisation</SelectItem>
              <SelectItem value="programme">Programme / Course</SelectItem>
              <SelectItem value="standalone">Standalone dataset</SelectItem>
            </SelectContent>
          </Select>
          {((form.destination?.primary as TemplatePrimaryDestination | undefined) ?? "person") === "person" && (
            <Input
              value={form.destination?.pipelineStage ?? ""}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  destination: {
                    primary:
                      (prev.destination?.primary as TemplatePrimaryDestination | undefined) ??
                      ("person" as TemplatePrimaryDestination),
                    ...prev.destination,
                    pipelineStage: e.target.value || undefined,
                  },
                }))
              }
              placeholder="Optional default pipeline stage"
              className="h-8 w-52 text-xs rounded-[var(--radius)] bg-background/60 border-border"
            />
          )}
          <Select
            value={form.columnTemplateId ?? "__no_templet__"}
            onValueChange={(val) =>
              setForm((prev) => ({
                ...prev,
                columnTemplateId: val === "__no_templet__" ? undefined : val,
              }))
            }
          >
            <SelectTrigger className="h-8 w-48 text-xs rounded-[var(--radius)] border-border bg-background">
              <SelectValue placeholder="No templet attached" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__no_templet__">No templet</SelectItem>
              {templates.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex flex-1 min-h-0 transition-[width] duration-200">
          <aside className="w-[220px] border-r border-border bg-card/50 shrink-0 overflow-auto flex flex-col">
            <div className="p-3 space-y-4">
              {PALETTE_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">{group.label}</p>
                  <div className="space-y-1">
                    {group.types.map((type) => {
                      const item = FIELD_PALETTE.find((p) => p.type === type);
                      if (!item) return null;
                      return (
                        <PaletteItem key={item.type} type={item.type} label={item.label} icon={item.icon} />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <main className="flex-1 flex min-w-0 min-h-0 relative">
            <CanvasDropZone
              canvasId={canvasId}
              form={form}
              selectedFieldId={selectedFieldId}
              sortableFieldIds={sortableFieldIds}
              onSelectField={handleSelectField}
              onRemoveField={removeField}
              onResizeField={updateFieldLayout}
              onFormNameChange={handleFormNameChange}
              isPaletteDragging={isPaletteDragging}
              dropOverId={overId}
              recentlySavedFieldId={savedFieldId}
            />

          {previewOpen && (
            <>
              <div className="w-px bg-border shrink-0" aria-hidden />
              <div
                className={cn(
                  "shrink-0 flex flex-col border-l border-border bg-background/60 overflow-hidden transition-all duration-300 ease-in-out",
                  previewMode === "mobile" && "w-[460px]",
                  previewMode === "tablet" && "w-[720px]"
                )}
              >
                <div className="shrink-0 flex items-center justify-between px-3 py-2 border-b border-border gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      Live Preview
                    </span>
                    {hasUnsavedDraft && (
                      <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                        Showing unsaved changes
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(false)}
                      className="hidden sm:inline-flex items-center rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                    >
                      Exit preview
                    </button>
                    <div className="flex rounded-md border border-border bg-card p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewMode("desktop")}
                        className={cn(
                          "p-1.5 rounded transition-colors",
                          previewMode === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                        )}
                        aria-label="Desktop view"
                      >
                        <Monitor className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode("tablet")}
                        className={cn(
                          "p-1.5 rounded transition-colors",
                          previewMode === "tablet" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                        )}
                        aria-label="Tablet view"
                      >
                        <Tablet className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode("mobile")}
                        className={cn(
                          "p-1.5 rounded transition-colors",
                          previewMode === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                        )}
                        aria-label="Mobile view"
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                <LivePreviewPanel form={form} fields={previewFields} previewMode={previewMode} />
              </div>
            </>
          )}

          <Sheet
            open={!!selectedField && !!draftConfig}
            onOpenChange={(open) => {
              if (!open) {
                handleDeselectField();
              }
            }}
          >
            <SheetContent side="right" className="w-full sm:min-w-[420px] sm:max-w-[420px] border-l border-border bg-card rounded-l-[var(--radius)]">
              <SheetHeader>
                <SheetTitle className="text-foreground">Field settings</SheetTitle>
                <SheetDescription>Configure label, placeholder, and required for this field.</SheetDescription>
              </SheetHeader>
              {selectedField && draftConfig && (
                <div className="mt-6">
                  <PropertiesPanel
                    field={{ ...selectedField, config: draftConfig.config as FormField["config"] }}
                    draftColSpan={draftConfig.colSpan}
                    onUpdateDraft={(updates) => {
                      setDraftConfig((prev) =>
                        prev
                          ? {
                              ...prev,
                              config: { ...prev.config, ...updates },
                            }
                          : prev,
                      );
                    }}
                    onUpdateColSpan={(colSpan) => {
                      setDraftConfig((prev) => (prev ? { ...prev, colSpan } : prev));
                    }}
                    onSave={handleSaveField}
                    onCancel={handleDeselectField}
                    columnTemplateId={form.columnTemplateId}
                    templates={templates}
                  />
                </div>
              )}
            </SheetContent>
          </Sheet>
        </main>
        </div>

        <DragOverlay>
          {activeDragId &&
            (String(activeDragId).startsWith(PALETTE_PREFIX) ? (
              (() => {
                const type = String(activeDragId).replace(PALETTE_PREFIX, "") as FormFieldType;
                const paletteItem = FIELD_PALETTE.find((p) => p.type === type);
                if (!paletteItem) return null;
                return (
                  <div
                    className={cn(
                      "flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs text-foreground cursor-grab shadow-lg opacity-90 scale-105",
                      "border-amber-500"
                    )}
                  >
                    <span className="text-amber-600 shrink-0">{paletteItem.icon}</span>
                    <span className="text-xs text-foreground">{paletteItem.label}</span>
                  </div>
                );
              })()
            ) : (
              (() => {
                const field = form.fields.find((f) => f.id === activeDragId);
                if (!field) return null;
                const layout = getFieldLayout(field);
                const rowSpan = (layout as { rowSpan?: number }).rowSpan;
                const label =
                  (field as { config?: { label?: string; heading?: string; content?: string } })
                    .config?.label ??
                  (field as { config?: { heading?: string } }).config?.heading ??
                  (field as { config?: { content?: string } }).config?.content ??
                  field.type;
                return (
                  <div
                    className={cn(
                      "h-11 flex items-center gap-2 rounded-md border bg-card px-3 min-w-0",
                      "border-amber-500 opacity-80 shadow-lg"
                    )}
                  >
                    <span className="shrink-0 text-muted-foreground">
                      {getFieldTypeIcon(field.type)}
                    </span>
                    <span className="text-sm font-medium text-foreground truncate flex-1 min-w-0">
                      {String(label).slice(0, 40)}
                      {String(label).length > 40 ? "…" : ""}
                    </span>
                    <div className="min-w-[88px] flex justify-end items-center shrink-0 pr-1">
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {getSpanBadgeLabel(layout.colSpan, rowSpan)}
                      </span>
                    </div>
                  </div>
                );
              })()
            ))}
        </DragOverlay>
      </DndContext>
      {previewOpen && previewMode === "desktop" && (
        <div className="fixed inset-0 z-40 bg-black/70 flex flex-col">
          <div className="flex items-center justify-between px-6 py-3 bg-background border-b border-border">
            <div className="flex items-center gap-2">
              <span className="font-semibold tracking-tight">LunexOS</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex rounded-md border border-border bg-card p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode("desktop")}
                  className={cn(
                    "p-1.5 rounded transition-colors",
                    previewMode === "desktop"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-label="Desktop view"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("tablet")}
                  className={cn(
                    "p-1.5 rounded transition-colors",
                    previewMode === "tablet"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-label="Tablet view"
                >
                  <Tablet className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("mobile")}
                  className={cn(
                    "p-1.5 rounded transition-colors",
                    previewMode === "mobile"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-label="Mobile view"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="hidden sm:block text-sm text-muted-foreground truncate max-w-xs">
                {form.name}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-[var(--radius)] h-8"
                onClick={() => setPreviewOpen(false)}
              >
                Exit preview
              </Button>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-2 rounded-full hover:bg-muted text-muted-foreground"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="bg-amber-500 text-amber-950 text-xs font-medium text-center py-1 flex items-center justify-center gap-2">
            <span>Preview Mode — this is exactly what your client sees</span>
          </div>
          <DesktopPreviewOverlay form={form} />
        </div>
      )}
    </div>
  );
}

const COL_SPAN_CLASSES = [
  "col-span-1",
  "col-span-2",
  "col-span-3",
  "col-span-4",
  "col-span-5",
  "col-span-6",
  "col-span-7",
  "col-span-8",
  "col-span-9",
  "col-span-10",
  "col-span-11",
  "col-span-12",
] as const;

function getFieldGridClass(field: FormField) {
  const layout = (field as { layout?: { colSpan?: number } }).layout;
  if (layout?.colSpan != null && layout.colSpan >= 1 && layout.colSpan <= 12) {
    return COL_SPAN_CLASSES[layout.colSpan - 1];
  }
  const cfg = (field as any).config as { width?: "full" | "half" | "third" };
  switch (cfg?.width) {
    case "half":
      return "col-span-12 md:col-span-6";
    case "third":
      return "col-span-12 md:col-span-4";
    default:
      return "col-span-12";
  }
}

function DesktopPreviewOverlay({ form }: { form: FormDefinition }) {
  const [answers, setAnswers] = useState<Record<string, string | string[] | boolean>>({});
  const [agree, setAgree] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (fieldId: string, value: string | string[] | boolean) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
  };

  const requiredMissing = form.fields.some((f) => {
    if (f.type === "sectionHeading" || f.type === "paragraph" || f.type === "divider") return false;
    const cfg = (f as FormField).config as { required?: boolean; minSelections?: number };
    const v = answers[f.id];

    if (f.type === "checkboxes") {
      const arr = Array.isArray(v) ? v : [];
      const min = cfg?.minSelections ?? 0;
      if (min > 0) return arr.length < min;
      return cfg?.required && arr.length === 0;
    }

    if (!cfg?.required) return false;
    if (Array.isArray(v)) return v.length === 0;
    return !v || String(v).trim() === "";
  });

  const termsField = form.fields.find((f) => f.type === "terms") as any;
  const termsRequired = !!termsField?.config?.requireAgreement;

  if (submitted) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="bg-card border border-border rounded-xl shadow-card p-8 max-w-md text-center flex flex-col items-center gap-3">
          <CheckCircle2 className="h-10 w-10 text-amber-500" />
          <h2 className="text-xl font-semibold text-foreground">
            This is what your client sees after submitting
          </h2>
          <p className="text-sm text-muted-foreground">
            The real submission page shows this confirmation once their responses are saved.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto py-8 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">{form.name}</h1>
          {form.description && (
            <p className="mt-1 text-sm text-muted-foreground">{form.description}</p>
          )}
        </div>
        <div className="bg-card border border-border rounded-xl shadow-card p-6 space-y-6">
          <div className="grid grid-cols-12 gap-4">
            {form.fields.map((field) => {
              const cfg = (field as FormField).config as any;
              const value = answers[field.id];
              const gridClass =
                field.type === "sectionHeading" || field.type === "divider"
                  ? "col-span-12"
                  : cn("col-span-12", getFieldGridClass(field as FormField));
              const isTermsField = field.type === "terms";
              return (
                <div key={field.id} className={gridClass}>
                  <FormFieldRenderer
                    field={field}
                    mode="preview"
                    value={
                      isTermsField
                        ? agree
                        : (value as string | string[] | boolean | undefined)
                    }
                    onChange={(val) => {
                      if (isTermsField) {
                        setAgree(Boolean(val));
                      } else {
                        handleChange(field.id, val);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div className="pt-4 border-t border-border">
            <Button
              type="button"
              className="w-full gradient-gold text-primary-foreground shadow-gold h-10"
              disabled={requiredMissing || (termsRequired && !agree)}
              onClick={() => setSubmitted(true)}
            >
              Submit
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
