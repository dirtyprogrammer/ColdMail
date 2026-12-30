import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5ED] text-[#32724C]">
        <Icon size={24} />
      </div>
      <h3 className="text-sm font-semibold text-[#14241E]">{title}</h3>
      <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#66786E]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
