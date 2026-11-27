import type { HTMLAttributes, ReactNode, TableHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function AppTable({ className, children, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="table-scroll quiet-scrollbar">
      <table className={cn("data-table app-table", className)} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableShell({ className, children, ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cn("table-card", className)} {...props}>
      <div className="table-scroll quiet-scrollbar">{children}</div>
    </div>
  );
}
