import { sileo } from "sileo";
import type { ReactNode } from "react";

type ToastOptions = {
  description?: ReactNode;
  duration?: number | null;
};

type ToastMethod = (message: string, options?: ToastOptions) => string;

const createToast = (type: "success" | "error" | "warning" | "info"): ToastMethod =>
  (message, options) => sileo[type]({ title: message, ...options });

export const toast = {
  success: createToast("success"),
  error: createToast("error"),
  warning: createToast("warning"),
  info: createToast("info"),
  dismiss: (id: string) => sileo.dismiss(id),
};
