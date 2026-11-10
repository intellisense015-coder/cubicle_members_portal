import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "danger";

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_CONFIG: Record<
  AlertVariant,
  { icon: LucideIcon; bg: string; border: string; text: string }
> = {
  info: {
    icon: Info,
    bg: "bg-[var(--info-soft)]",
    border: "border-[var(--info)]/20",
    text: "text-[var(--info)]",
  },
  success: {
    icon: CheckCircle2,
    bg: "bg-[var(--success-soft)]",
    border: "border-[var(--success)]/20",
    text: "text-[var(--success)]",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-[var(--warning-soft)]",
    border: "border-[var(--warning)]/20",
    text: "text-[var(--warning)]",
  },
  danger: {
    icon: AlertCircle,
    bg: "bg-[var(--error-soft)]",
    border: "border-[var(--error)]/20",
    text: "text-[var(--error)]",
  },
};

export function Alert({
  variant = "info",
  title,
  children,
  onDismiss,
  className,
}: AlertProps) {
  const { icon: Icon, bg, border, text } = ALERT_CONFIG[variant];

  return (
    <div
      role="alert"
      className={cn("relative flex items-start gap-3 rounded-2xl border p-3.5", bg, border, className)}
    >
      <Icon size={18} className={cn("mt-0.5 shrink-0", text)} />
      <div className="flex-1 text-xs text-[var(--text-primary)]">
        {title && <h5 className={cn("mb-0.5 font-semibold", text)}>{title}</h5>}
        <div className="leading-relaxed">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          aria-label="Dismiss alert"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
