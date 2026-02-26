import { cn } from "@/lib/utils";

type StatusVariant = "success" | "warning" | "danger" | "info" | "muted";

const variantStyles: Record<StatusVariant, string> = {
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/30",
  danger: "bg-destructive/15 text-destructive border-destructive/30",
  info: "bg-info/15 text-info border-info/30",
  muted: "bg-muted text-muted-foreground border-border",
};

const variantIcons: Record<StatusVariant, string> = {
  success: "✅",
  warning: "🟡",
  danger: "🔴",
  info: "🔵",
  muted: "⚪",
};

interface StatusBadgeProps {
  variant: StatusVariant;
  label: string;
  showIcon?: boolean;
  className?: string;
}

export function StatusBadge({ variant, label, showIcon = true, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className
      )}
    >
      {showIcon && <span className="text-[10px]">{variantIcons[variant]}</span>}
      {label}
    </span>
  );
}

/** Map a document status string to a StatusBadge variant. */
export function docStatusToVariant(
  status: string
): StatusVariant {
  switch (status) {
    case "Verified":
      return "success";
    case "Uploaded":
      return "info";
    case "Expired":
      return "danger";
    case "Not Uploaded":
    default:
      return "muted";
  }
}
