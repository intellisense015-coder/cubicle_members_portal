"use client";

import { useState, type MouseEvent } from "react";
import { motion } from "framer-motion";

export interface BookRoomButtonProps {
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function BookRoomButton({
  onClick,
  loading = false,
  disabled = false,
  label = "Book a room",
  className = "",
}: BookRoomButtonProps) {
  const [asyncLoading, setAsyncLoading] = useState(false);
  const isLoading = loading || asyncLoading;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!onClick || isLoading || disabled) return;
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
      type="button"
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      onClick={handleClick}
      whileHover={!disabled && !isLoading ? { y: -2, scale: 1.01 } : undefined}
      whileTap={!disabled && !isLoading ? { y: 0, scale: 0.985 } : undefined}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={("exact-add-lead-btn " + className).trim()}
    >
      <span className="add-lead-label">{label}</span>
    </motion.button>
  );
}

export default BookRoomButton;
