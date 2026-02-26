import { useState } from "react";
import { Plus, Pencil, Trash2, FolderOpen, LayoutTemplate, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useData } from "@/context/DataContext";
import type { ColumnTemplateFolderType } from "@/services/types";

const folderTypes: { value: ColumnTemplateFolderType; label: string }[] = [
  { value: "documents", label: "Documents" },
  { value: "images", label: "Images" },
  { value: "videos", label: "Videos" },
  { value: "general", label: "General" },
];

export default function Templates() {
  const { templates, addTemplate, updateTemplate, deleteTemplate, isLoading } = useData();
  const safeTemplates = templates ?? [];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [fields, setFields] = useState<string[]>([]);
  const [folders, setFolders] = useState<{ name: string; type: ColumnTemplateFolderType }[]>([]);

  const isEditorOpen = isCreating || editingId !== null;

  const startCreate = () => {
    setIsCreating(true);
    setEditingId(null);
    setName("");
    setFields([""]);
    setFolders([]);
  };

  const startEdit = (id: string) => {
    const t = safeTemplates.find((x) => x.id === id);
    if (!t) return;
    setIsCreating(false);
    setEditingId(id);
    setName(t.name);
    setFields(t.fields.length ? [...t.fields] : [""]);
    setFolders(t.folders.map((f) => ({ name: f.name, type: f.type })));
  };

  const closeEditor = () => {
    setIsCreating(false);
    setEditingId(null);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const cleanedFields = fields.map((f) => f.trim()).filter(Boolean);
    const cleanedFolders = folders
      .map((f) => ({ ...f, name: f.name.trim() }))
      .filter((f) => f.name.length > 0);

    if (!trimmedName) return;

    if (isCreating) {
      await addTemplate({
        name: trimmedName,
        fields: cleanedFields,
        folders: cleanedFolders.map((f, index) => ({
          id: `folder-${Date.now()}-${index}`,
          name: f.name,
          type: f.type,
        })),
      });
    } else if (editingId) {
      await updateTemplate(editingId, {
        name: trimmedName,
        fields: cleanedFields,
        folders: cleanedFolders.map((f, index) => ({
          id: `folder-${Date.now()}-${index}`,
          name: f.name,
          type: f.type,
        })),
      });
    }

    closeEditor();
  };

  const handleDelete = async (id: string) => {
    await deleteTemplate(id);
    if (editingId === id) closeEditor();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Templates</h1>
          <p className="text-muted-foreground text-sm">
            Save your most used field sets and folder structures so forms and imports can reuse the same columns.
          </p>
        </div>
        <Button
          onClick={startCreate}
          className="gradient-gold text-primary-foreground shadow-gold gap-2 h-9 px-4"
          disabled={isLoading}
        >
          <Plus className="h-4 w-4" />
          New template
        </Button>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading templates…</span>
        </div>
      )}

      {isEditorOpen && (
        <div className="bg-card border border-border rounded-xl shadow-card p-6 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {isCreating ? "Create new template" : "Edit template"}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Templates define reusable columns and optional folders that other pages can apply.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={closeEditor}>
              Cancel
            </Button>
          </div>

          <div className="space-y-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Template name e.g. Person details"
              className="max-w-md"
            />
          </div>

          <section className="space-y-2">
            <div>
              <h3 className="text-sm font-medium">Fields</h3>
              <p className="text-xs text-muted-foreground">
                Add as many fields as you need. These become the column labels when this template is used.
              </p>
            </div>
            <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 border border-border rounded-lg p-3 bg-muted/20">
              {fields.map((field, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={field}
                    onChange={(e) => {
                      const next = [...fields];
                      next[index] = e.target.value;
                      setFields(next);
                    }}
                    placeholder="Field name"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-destructive hover:text-destructive"
                    onClick={() => setFields(fields.filter((_, i) => i !== index))}
                    aria-label="Remove field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="w-full border-dashed"
                onClick={() => setFields([...fields, ""])}
              >
                <Plus className="h-4 w-4 mr-1" /> Add field
              </Button>
            </div>
          </section>

          <section className="space-y-2">
            <div>
              <h3 className="text-sm font-medium">Folders</h3>
              <p className="text-xs text-muted-foreground">
                Optional logical folders created when this template is applied (for documents, images, videos, etc.).
              </p>
            </div>
            <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 border border-border rounded-lg p-3 bg-muted/20">
              {folders.map((folder, index) => (
                <div key={index} className="flex items-center gap-2 flex-wrap">
                  <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0 mt-2" />
                  <Input
                    value={folder.name}
                    onChange={(e) => {
                      const next = [...folders];
                      next[index] = { ...next[index], name: e.target.value };
                      setFolders(next);
                    }}
                    placeholder="Folder name e.g. Documents"
                    className="flex-1 min-w-[120px]"
                  />
                  <select
                    value={folder.type}
                    onChange={(e) => {
                      const next = [...folders];
                      next[index] = { ...next[index], type: e.target.value as ColumnTemplateFolderType };
                      setFolders(next);
                    }}
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    {folderTypes.map((ft) => (
                      <option key={ft.value} value={ft.value}>
                        {ft.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-destructive hover:text-destructive"
                    onClick={() => setFolders(folders.filter((_, i) => i !== index))}
                    aria-label="Remove folder"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="w-full border-dashed"
                onClick={() => setFolders([...folders, { name: "", type: "general" }])}
              >
                <Plus className="h-4 w-4 mr-1" /> Add folder
              </Button>
            </div>
          </section>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={closeEditor}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="gradient-gold text-primary-foreground shadow-gold"
              onClick={handleSave}
              disabled={!name.trim()}
            >
              Save template
            </Button>
          </div>
        </div>
      )}

      {!isLoading && safeTemplates.length === 0 && !isEditorOpen && (
        <div className="flex flex-col items-center justify-center py-20 px-6 bg-card rounded-xl border border-border shadow-card text-center max-w-lg mx-auto">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 ring-4 ring-primary/5">
            <LayoutTemplate className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-xl font-semibold mb-2">No templates yet</h2>
          <p className="text-muted-foreground text-sm mb-6 max-w-md">
            Create reusable field sets and folders so every form and CSV import can share the same structure.
          </p>
          <Button
            variant="gold"
            size="lg"
            className="gap-2"
            onClick={startCreate}
          >
            <Plus className="h-4 w-4" />
            Create your first template
          </Button>
        </div>
      )}

      {!isLoading && safeTemplates.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {safeTemplates.map((t) => {
            const fields = t.fields ?? [];
            const folders = t.folders ?? [];
            const fieldCount = fields.length;
            const folderCount = folders.length;

            return (
              <div
                key={t.id}
                className="bg-card border border-border rounded-xl p-5 shadow-card transition-shadow hover:shadow-lg"
              >
                <h3 className="font-semibold mb-1 truncate" title={t.name}>
                  {t.name}
                </h3>
                <p className="text-sm text-muted-foreground mb-1 line-clamp-2">
                  {fieldCount === 0
                    ? "No fields"
                    : fieldCount <= 4
                    ? fields.join(", ")
                    : `${fields.slice(0, 4).join(", ")}, +${fieldCount - 4} more`}
                </p>
                {folderCount > 0 && (
                  <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1 flex-wrap">
                    <FolderOpen className="h-3 w-3 shrink-0" />
                    {folderCount > 3
                      ? `${folders
                          .slice(0, 3)
                          .map((f) => f.name)
                          .join(", ")}, +${folderCount - 3} more`
                      : folders.map((f) => f.name).join(", ")}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60 mt-2">
                  <span className="text-xs text-muted-foreground">
                    {fieldCount} fields · {folderCount} folders
                  </span>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs gap-1"
                      onClick={() => startEdit(t.id)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(t.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

