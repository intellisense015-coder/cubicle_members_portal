"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { Toaster, sileo } from "sileo";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  title: string;
  message?: string;
  variant?: ToastVariant;
  duration?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const toast = useCallback(
    ({
      title,
      message,
      variant = "info",
      duration = 3200,
      actionLabel,
      onAction,
    }: ToastOptions) => {
      const options = {
        description: message,
        duration,
        button: actionLabel
          ? { title: actionLabel, onClick: onAction ?? (() => undefined) }
          : undefined,
      };

      const id =
        variant === "success"
          ? sileo.success(options)
          : variant === "error"
            ? sileo.error(options)
            : variant === "warning"
              ? sileo.warning(options)
              : sileo.info(options);

      return String(id);
    },
    [],
  );

  const dismiss = useCallback((id: string) => {
    sileo.dismiss(id);
  }, []);

  const value = useMemo(() => ({ toast, dismiss }), [dismiss, toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toaster position="top-center" offset={{ top: 16 }} theme="system" />
    </ToastContext.Provider>
  );
}

export function useAppToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useAppToast must be used within ToastProvider");
  return context;
}
