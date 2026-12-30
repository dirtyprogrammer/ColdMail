import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "neutral"
  | "mint"
  | "success"
  | "warning"
  | "danger"
  | "info";

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-gray-100 text-gray-600",
  mint: "bg-[#EAF5ED] text-[#245B3D]",
  success: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
  warning: "bg-amber-50 text-amber-700 border border-amber-200/70",
  danger: "bg-red-50 text-red-700 border border-red-200/70",
  info: "bg-sky-50 text-sky-700 border border-sky-200/70",
};

export function Badge({
  variant = "neutral",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function getStatusBadgeVariant(status?: string): BadgeVariant {
  const s = (status || "").toLowerCase();
  if (s === "active" || s === "connected" || s === "replied" || s === "qualified")
    return "success";
  if (s === "completed" || s === "sent" || s === "scheduled" || s === "contacted")
    return "info";
  if (s === "paused" || s === "pending" || s === "expired" || s === "demo")
    return "warning";
  if (s === "bounced" || s === "failed" || s === "revoked" || s === "cancelled" || s === "unsubscribed")
    return "danger";
  return "neutral";
}
