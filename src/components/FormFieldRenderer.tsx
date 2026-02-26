import React from "react";

import type { FormField, TextFormatting } from "@/data/forms";
import { cn } from "@/lib/utils";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface FormFieldRendererProps {
  field: FormField;
  mode: "preview" | "fill";
  value?: string | string[] | boolean;
  onChange?: (value: string | string[] | boolean) => void;
  previewAnswers?: Record<string, string | string[] | boolean>;
}

function applyFormattingClasses(formatting?: TextFormatting) {
  const classes: string[] = [];
  if (!formatting) return "";
  if (formatting.bold) classes.push("font-semibold");
  if (formatting.italic) classes.push("italic");
  if (formatting.underline) classes.push("underline");
  switch (formatting.size) {
    case "sm":
      classes.push("text-sm");
      break;
    case "md":
      classes.push("text-base");
      break;
    case "lg":
      classes.push("text-lg");
      break;
    case "xl":
      classes.push("text-xl");
      break;
    default:
      break;
  }
  switch (formatting.align) {
    case "center":
      classes.push("text-center");
      break;
    case "right":
      classes.push("text-right");
      break;
    default:
      classes.push("text-left");
  }
  return classes.join(" ");
}

export function FormFieldRenderer({
  field,
  mode,
  value,
  onChange,
}: FormFieldRendererProps) {
  const cfg = (field as FormField).config as any;
  const isPreview = mode === "preview";

  const commonInputProps = {
    className:
      "w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
  };

  const label = cfg?.label as string | undefined;
  const isRequired =
    cfg?.required && field.type !== "paragraph" && field.type !== "divider";

  if (field.type === "sectionHeading") {
    const headingStyle = cfg?.headingStyle as "sm" | "md" | "lg" | undefined;
    const sizeClass =
      headingStyle === "lg"
        ? "text-xl font-bold"
        : headingStyle === "sm"
        ? "text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        : "text-base font-semibold";
    return (
      <div className="mt-4 mb-2 col-span-12">
        <p
          className={cn(
            sizeClass,
            applyFormattingClasses(
              cfg?.headingFormatting as TextFormatting | undefined,
            ),
          )}
        >
          {cfg?.heading ?? "Section"}
        </p>
        {cfg?.subheading && (
          <p className="text-xs text-muted-foreground mt-0.5">
            {cfg.subheading}
          </p>
        )}
        {cfg?.showDivider && <hr className="mt-2 border-t border-border" />}
      </div>
    );
  }

  if (field.type === "paragraph") {
    return (
      <div className="col-span-12">
        <p
          className={cn(
            "text-sm text-muted-foreground",
            applyFormattingClasses(cfg?.formatting as TextFormatting | undefined),
          )}
        >
          {cfg?.content}
        </p>
      </div>
    );
  }

  if (field.type === "divider") {
    const style = cfg?.style as "solid" | "dashed" | "double" | undefined;
    if (cfg?.label) {
      return (
        <div className="col-span-12 my-3">
          <div className="flex items-center gap-3 mb-1">
            <hr className="flex-1 border-t border-border" />
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              {cfg.label}
            </span>
            <hr className="flex-1 border-t border-border" />
          </div>
          <hr
            className={cn(
              "border-t border-border",
              style === "dashed" && "border-dashed",
              style === "double" && "border-double border-t-4",
            )}
          />
        </div>
      );
    }
    return (
      <div className="col-span-12 my-3">
        <hr
          className={cn(
            "border-t border-border",
            style === "dashed" && "border-dashed",
            style === "double" && "border-double border-t-4",
          )}
        />
      </div>
    );
  }

  if (field.type === "terms") {
    const checked = Boolean(value);
    const handleToggle = (next: boolean) => {
      onChange?.(next);
    };
    return (
      <div className="col-span-12 space-y-2">
        <div className="rounded-md border border-input p-3 max-h-40 overflow-y-auto text-xs text-muted-foreground bg-muted/20">
          {cfg?.content ?? "Terms and conditions..."}
        </div>
        {cfg?.requireAgreement && (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => handleToggle(e.target.checked)}
              className="rounded border-input"
            />
            <span>
              {cfg?.agreementLabel ??
                "I have read and agree to the terms above."}
            </span>
          </label>
        )}
      </div>
    );
  }

  const renderLabel = () =>
    label ? (
      <label
        className={cn(
          "block text-xs font-medium text-foreground",
          applyFormattingClasses(
            cfg?.labelFormatting as TextFormatting | undefined,
          ),
        )}
      >
        {label}
        {isRequired && <span className="text-red-600 ml-0.5">*</span>}
      </label>
    ) : null;

  const wrapperClass = "col-span-12 space-y-1";

  if (
    field.type === "text" ||
    field.type === "email" ||
    field.type === "phone"
  ) {
    const inputType = field.type === "email" ? "email" : "text";
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <input
          type={inputType}
          required={isRequired && !isPreview}
          value={(value as string) ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={cfg?.placeholder}
          {...commonInputProps}
        />
      </div>
    );
  }

  if (field.type === "number") {
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <div className="flex items-center gap-1">
          {cfg?.unitLabel && (
            <span className="text-sm text-muted-foreground border border-border rounded-l-md px-2 h-9 flex items-center bg-muted">
              {cfg.unitLabel}
            </span>
          )}
          <input
            type="number"
            min={cfg?.min as number | undefined}
            max={cfg?.max as number | undefined}
            required={isRequired && !isPreview}
            value={(value as string) ?? ""}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={cfg?.placeholder}
            className={cn(
              commonInputProps.className,
              cfg?.unitLabel && "rounded-l-none",
            )}
          />
        </div>
      </div>
    );
  }

  if (field.type === "price") {
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <div className="flex items-center gap-0">
          {cfg?.currency && (
            <span className="text-sm border border-border rounded-l-md px-3 h-9 flex items-center bg-muted text-muted-foreground border-r-0">
              {cfg.currency}
            </span>
          )}
          <input
            type="number"
            step="0.01"
            min={cfg?.min as number | undefined}
            max={cfg?.max as number | undefined}
            required={isRequired && !isPreview}
            value={(value as string) ?? ""}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={cfg?.placeholder ?? "0.00"}
            className={cn(
              commonInputProps.className,
              cfg?.currency && "rounded-l-none",
            )}
          />
        </div>
      </div>
    );
  }

  if (field.type === "image" || field.type === "fileUpload") {
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onChange?.(file.name);
      }
    };

    const acceptMap: Record<string, string> = {
      pdf: ".pdf,application/pdf",
      images: "image/*",
      word: ".doc,.docx",
      any: "*/*",
    };

    const acceptedTypes = cfg?.acceptedTypes as string | undefined;
    const acceptValue =
      field.type === "image"
        ? "image/*"
        : acceptMap[acceptedTypes ?? "any"] ?? "*/*";

    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        {isPreview ? (
          <div className="w-full border-2 border-dashed border-gray-300 rounded-md p-4 flex flex-col items-center justify-center gap-1.5 bg-gray-50 min-h-[80px] text-xs text-gray-500">
            <Upload className="h-6 w-6 text-gray-400" />
            <span>
              {cfg?.allowMultiple
                ? "Click to upload files"
                : "Click to upload a file"}
            </span>
            {cfg?.maxFileSize && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Max {cfg.maxFileSize} MB
              </p>
            )}
            {field.type === "image" ? (
              <p className="text-xs text-muted-foreground">
                Accepted: images only
              </p>
            ) : (
              acceptedTypes &&
              acceptedTypes !== "any" && (
                <p className="text-xs text-muted-foreground">
                  Accepted: {acceptedTypes}
                </p>
              )
            )}
          </div>
        ) : (
          <input
            type="file"
            accept={acceptValue}
            multiple={Boolean(cfg?.allowMultiple)}
            required={isRequired}
            onChange={handleFileChange}
            className="w-full text-sm text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
          />
        )}
      </div>
    );
  }

  if (field.type === "longText") {
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <textarea
          required={isRequired && !isPreview}
          value={(value as string) ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          rows={3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-y"
          placeholder={cfg?.placeholder}
        />
      </div>
    );
  }

  if (field.type === "date") {
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <input
          type="date"
          required={isRequired && !isPreview}
          value={(value as string) ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          className={cn(
            "w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [color-scheme:light]",
          )}
        />
        {cfg?.includeExpiry && (
          <div className="mt-2 space-y-1">
            <label className="block text-xs font-medium text-foreground">
              Expiry date
            </label>
            <input
              type="date"
              className={cn(
                "w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [color-scheme:light]",
              )}
              onChange={(e) => onChange?.(e.target.value)}
            />
          </div>
        )}
        {cfg?.dateFormat && (
          <p className="text-xs text-muted-foreground mt-1">
            Format: {cfg.dateFormat}
          </p>
        )}
      </div>
    );
  }

  if (field.type === "dropdown") {
    const options = (cfg?.options ?? []) as { id: string; label: string }[];
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <select
          required={isRequired && !isPreview}
          value={(value as string) ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">Select…</option>
          {options.map((opt) => (
            <option key={opt.id} value={opt.label}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "radio") {
    const options = (cfg?.options ?? []) as { id: string; label: string }[];
    const current = (value as string) ?? "";
    const isHorizontal = cfg?.layout === "horizontal";
    return (
      <div className={wrapperClass}>
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        <div
          className={cn(
            isHorizontal ? "flex flex-wrap gap-4" : "space-y-1.5",
          )}
        >
          {options.map((opt) => (
            <label
              key={opt.id}
              className="flex items-center gap-2 text-sm cursor-pointer"
            >
              <input
                type="radio"
                name={field.id}
                required={isRequired && !isPreview}
                checked={current === opt.label}
                onChange={() => onChange?.(opt.label)}
                className="rounded-full border-input"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (field.type === "checkboxes") {
    const items = (cfg?.items ?? []) as { id: string; label: string }[];
    const arr = (value as string[]) ?? [];
    return (
      <div
        className={cn(
          wrapperClass,
          "grid gap-1.5",
          cfg?.columns === 2 && "grid-cols-2",
          cfg?.columns === 3 && "grid-cols-3",
          cfg?.columns === 4 && "grid-cols-4",
        )}
      >
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1">
            {cfg.helperText}
          </p>
        )}
        {items.map((item) => {
          const checked = arr.includes(item.label);
          return (
            <label
              key={item.id}
              className="flex items-center gap-2 text-sm cursor-pointer"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  const next = e.target.checked
                    ? [...arr, item.label]
                    : arr.filter((x) => x !== item.label);
                  onChange?.(next);
                }}
                className="rounded border-input"
              />
              <span>{item.label}</span>
            </label>
          );
        })}
        {cfg?.minSelections > 0 && (
          <p className="text-xs text-muted-foreground mt-1 col-span-full">
            Select at least {cfg.minSelections} option
            {cfg.minSelections > 1 ? "s" : ""}
          </p>
        )}
      </div>
    );
  }

  if (field.type === "skillMatrix") {
    const groups =
      (cfg?.groups as {
        id: string;
        name: string;
        skills: { id: string; label: string }[];
      }[]) ?? [];
    const cols = cfg?.columns;
    const current = ((value as string[]) ?? []) as string[];
    return (
      <div
        className={cn(
          wrapperClass,
          "grid gap-3",
          cols === 2 && "md:grid-cols-2",
          cols === 3 && "md:grid-cols-3",
          cols === 4 && "md:grid-cols-4",
        )}
      >
        {renderLabel()}
        {cfg?.helperText && (
          <p className="text-xs text-muted-foreground mt-0.5 mb-1 col-span-full">
            {cfg.helperText}
          </p>
        )}
        {groups.map((group) => (
          <div key={group.id}>
            <p className="text-xs font-semibold text-foreground mb-1">
              {group.name}
            </p>
            <div className="space-y-1">
              {(group.skills ?? []).map((skill) => {
                const val = `${group.id}:${skill.label}`;
                const checked = current.includes(val);
                return (
                  <label
                    key={skill.id}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const prevArr = current;
                        const next = e.target.checked
                          ? [...prevArr, val]
                          : prevArr.filter((x) => x !== val);
                        onChange?.(next);
                      }}
                      className="rounded border-input h-3.5 w-3.5"
                    />
                    <span>{skill.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (field.type === "signature") {
    const fullNameValue = (value as string) ?? "";
    const signatureSize = cfg?.signatureSize as
      | "small"
      | "medium"
      | "large"
      | undefined;
    const sizeClass =
      signatureSize === "small"
        ? "h-16"
        : signatureSize === "large"
        ? "h-32"
        : "h-24";
    return (
      <div className={wrapperClass}>
        {cfg?.includeFullName && (
          <div className="space-y-1 mb-2">
            <label className="block text-xs font-medium text-foreground">
              Full Name
            </label>
            <input
              type="text"
              value={fullNameValue}
              onChange={(e) => onChange?.(e.target.value)}
              className={cn(
                "w-full h-8 rounded-md border border-input bg-background px-2 text-sm",
              )}
            />
          </div>
        )}
        <div className="space-y-1">
          <label
            className={cn(
              "block text-xs font-medium text-foreground",
              applyFormattingClasses(
                cfg?.labelFormatting as TextFormatting | undefined,
              ),
            )}
          >
            {cfg?.label ?? "Signature"}
            {isRequired && <span className="text-red-500 ml-0.5">*</span>}
          </label>
          {cfg?.helperText && (
            <p className="text-xs text-muted-foreground mt-0.5 mb-1">
              {cfg.helperText}
            </p>
          )}
          <div
            className={cn(
              "rounded-md border border-dashed border-input bg-muted/30 flex items-center justify-center text-xs text-muted-foreground",
              sizeClass,
            )}
          >
            Sign here
          </div>
        </div>
        {cfg?.includeDate && (
          <div className="mt-2 space-y-1">
            <label className="block text-xs font-medium text-foreground">
              Date
            </label>
            <input
              type="date"
              className={cn(
                "w-48 h-8 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [color-scheme:light]",
              )}
            />
          </div>
        )}
      </div>
    );
  }

  // Fallback simple text input
  return (
    <div className={wrapperClass}>
      {renderLabel()}
      {cfg?.helperText && (
        <p className="text-xs text-muted-foreground mt-0.5 mb-1">
          {cfg.helperText}
        </p>
      )}
      <input
        type="text"
        value={(value as string) ?? ""}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={cfg?.placeholder}
        {...commonInputProps}
      />
    </div>
  );
}

// Optional helper for loading states if needed in future
export function FormFieldLoadingSkeleton() {
  return (
    <div className="col-span-12 flex items-center justify-center py-8 text-muted-foreground text-sm gap-2">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span>Loading form…</span>
    </div>
  );
}

