import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E5ECE6] bg-white",
        className
      )}
    >
      {children}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  note?: string;
  icon: LucideIcon;
  className?: string;
}

export function StatCard({
  title,
  value,
  note,
  icon: Icon,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E5ECE6] bg-white p-5 transition hover:border-[#C5DEC9] hover:shadow-sm",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-[#66786E]">{title}</span>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-[#14241E]">
        {value}
      </p>
      {note && <p className="mt-1.5 text-xs text-[#7D8E84]">{note}</p>}
    </div>
  );
}
