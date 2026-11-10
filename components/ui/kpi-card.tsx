"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";

export type KpiTone = "neutral" | "success" | "warning" | "danger" | "brand";

export interface KpiCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  detail?: string;
  trend?: {
    value: number;
    label?: string;
  };
  tone?: KpiTone;
  onClick?: () => void;
  className?: string;
}

const TONE_STYLES: Record<KpiTone, { bg: string; text: string }> = {
  neutral: {
    bg: "bg-[var(--surface-soft)]",
    text: "text-[var(--text-primary)]",
  },
  brand: {
    bg: "bg-[var(--primary-soft)]",
    text: "text-[var(--primary)]",
  },
  success: {
    bg: "bg-[var(--success-soft)]",
    text: "text-[var(--success)]",
  },
  warning: {
    bg: "bg-[var(--warning-soft)]",
    text: "text-[var(--warning)]",
  },
  danger: {
    bg: "bg-[var(--error-soft)]",
    text: "text-[var(--error)]",
  },
};

export function KpiCard({
  label,
  value,
  icon,
  detail,
  trend,
  tone = "neutral",
  onClick,
  className = "",
}: KpiCardProps) {
  const toneClasses = TONE_STYLES[tone];
  const cardClasses = [
    "kpi-card-modern relative flex flex-col rounded-[26px] bg-[var(--surface)] p-5 transition-all duration-200",
    onClick ? "cursor-pointer" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      whileHover={onClick ? { y: -2 } : undefined}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cardClasses}
    >
      <div className="stat-card-header mb-3 flex items-center justify-between gap-2">
        <span className="stat-label truncate text-xs font-semibold tracking-wide text-black dark:text-white">
          {label}
        </span>
        {icon && (
          <span className={"stat-icon shrink-0 rounded-xl p-2 text-sm " + toneClasses.bg + " " + toneClasses.text}>
            {icon}
          </span>
        )}
      </div>

      <div className="mb-1 flex items-baseline gap-2">
        <strong className={"tabular-numbers text-2xl font-extrabold tracking-tight sm:text-3xl " + toneClasses.text}>
          {value}
        </strong>
      </div>

      {(trend || detail) && (
        <div className="stat-card-footer mt-auto flex items-center gap-2 pt-2 text-xs">
          {trend && (
            <span
              className={
                "tabular-numbers inline-flex items-center gap-1 font-semibold " +
                (trend.value > 0
                  ? "text-[var(--success)]"
                  : trend.value < 0
                    ? "text-[var(--error)]"
                    : "text-[var(--text-muted)]")
              }
            >
              {trend.value > 0 ? (
                <TrendingUp size={13} />
              ) : trend.value < 0 ? (
                <TrendingDown size={13} />
              ) : (
                <Minus size={13} />
              )}
              {trend.value > 0 ? "+" + trend.value + "%" : trend.value + "%"}
              {trend.label && <span className="font-normal text-[var(--text-muted)]">{trend.label}</span>}
            </span>
          )}
          {detail && <small className="stat-detail truncate text-[11px] leading-4 text-black dark:text-white">{detail}</small>}
        </div>
      )}
    </motion.div>
  );
}

export function KpiGrid({
  children,
  columns = 4,
}: {
  children: ReactNode;
  columns?: 2 | 3 | 4;
}) {
  const colClass =
    columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 3
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return <section className={"grid w-full gap-4 " + colClass}>{children}</section>;
}
