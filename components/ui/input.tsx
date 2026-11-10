"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leftIcon, rightIcon, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : generatedId);
  const messageId = inputId + "-message";

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold text-[var(--text-secondary)]">
          {label}
        </label>
      )}
      <div className="relative flex w-full items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 flex items-center justify-center text-[var(--text-muted)]">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? messageId : undefined}
          {...props}
          className={cn(
            "h-10 w-full rounded-xl border bg-[var(--surface)] text-xs text-[var(--text-primary)] outline-none transition-all placeholder:text-[var(--text-muted)] focus:ring-2 disabled:bg-[var(--surface-soft)] disabled:opacity-50",
            leftIcon ? "pl-9" : "pl-3",
            rightIcon ? "pr-9" : "pr-3",
            error
              ? "border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error-soft)]"
              : "border-[var(--border)] focus:border-[var(--border-focus)] focus:ring-[var(--primary-glow)]",
          )}
        />
        {rightIcon && (
          <span className="absolute right-3 flex items-center justify-center text-[var(--text-muted)]">
            {rightIcon}
          </span>
        )}
      </div>
      {error ? (
        <span id={messageId} className="text-[11px] font-medium text-[var(--error)]">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="text-[11px] text-[var(--text-muted)]">
          {hint}
        </span>
      ) : null}
    </div>
  );
});

Input.displayName = "Input";
