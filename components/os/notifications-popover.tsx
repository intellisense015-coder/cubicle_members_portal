"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bell, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: "warning" | "danger" | "info" | "success";
  href?: string;
}

export function NotificationsPopover({
  notifications = [],
  onNavigate,
}: {
  notifications: NotificationItem[];
  onNavigate?: (href: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-soft)]"
        aria-label="View notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell size={18} />
        {notifications.length > 0 && (
          <span className="tabular-numbers absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--error)] px-1 text-[10px] font-bold text-[var(--error-foreground)]">
            {notifications.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] shadow-[var(--dialog-shadow)] sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] p-4">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-primary)]">Action Items & Alerts</h4>
              <p className="text-[10px] text-[var(--text-muted)]">
                Workspace tasks requiring your attention
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
              aria-label="Close notifications"
            >
              <X size={14} />
            </button>
          </div>

          <div className="custom-scrollbar max-h-80 divide-y divide-[var(--border)] overflow-y-auto">
            {notifications.length ? (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.href) onNavigate?.(item.href);
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-[var(--surface-soft)]"
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      item.tone === "danger" && "bg-[var(--error)]",
                      item.tone === "warning" && "bg-[var(--warning)]",
                      item.tone === "success" && "bg-[var(--success)]",
                      item.tone === "info" && "bg-[var(--primary)]",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <span className="line-clamp-2 block text-[11px] text-[var(--text-muted)]">
                      {item.detail}
                    </span>
                    <span className="mt-1 block text-[9px] text-[var(--text-muted)]">{item.time}</span>
                  </span>
                  {item.href ? (
                    <ArrowRight size={13} className="mt-1 shrink-0 text-[var(--text-muted)]" />
                  ) : (
                    <Check size={13} className="mt-1 shrink-0 text-[var(--success)]" />
                  )}
                </button>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                No active notifications right now.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
