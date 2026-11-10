"use client";

import {
  Children,
  forwardRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { LoaderCircle } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "brand"
  | "secondary"
  | "soft"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "ref" | "children"> {
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className = "",
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    children,
    onClick,
    ...props
  },
  ref,
) {
  const [asyncLoading, setAsyncLoading] = useState(false);
  const buttonVariant = variant === "brand" ? "primary" : variant === "soft" ? "secondary" : variant;
  const actionLabel = Children.toArray(children)
    .filter((child): child is string => typeof child === "string")
    .join(" ")
    .trim();
  const resolvedVariant = /^(back|cancel)\b/i.test(actionLabel) ? "danger" : buttonVariant;
  const isLoading = loading || asyncLoading;
  const isDisabled = disabled || isLoading;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!onClick || isLoading) return;

    const result = onClick(event);
    const promise = result as unknown as PromiseLike<unknown> | undefined;

    if (promise && typeof promise.then === "function") {
      setAsyncLoading(true);
      void promise.then(
        () => setAsyncLoading(false),
        () => setAsyncLoading(false),
      );
    }
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading}
      aria-disabled={isDisabled}
      onClick={onClick ? handleClick : undefined}
      whileHover={!isDisabled ? { y: -1, scale: 1.005 } : undefined}
      whileTap={!isDisabled ? { y: 0, scale: 0.98 } : undefined}
      transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
      className={[
        "button app-button",
        "button-" + resolvedVariant,
        "button-" + size,
        fullWidth ? "button-full-width" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")
        .trim()}
      {...props}
    >
      {isLoading && <LoaderCircle size={size === "xs" || size === "sm" ? 13 : 15} className="button-spinner shrink-0" />}
      {!isLoading && leftIcon && <span className="button-icon-slot button-icon-left shrink-0">{leftIcon}</span>}
      {children && <span className="button-label truncate">{children}</span>}
      {!isLoading && rightIcon && <span className="button-icon-slot button-icon-right shrink-0">{rightIcon}</span>}
    </motion.button>
  );
});

Button.displayName = "Button";

export default Button;
