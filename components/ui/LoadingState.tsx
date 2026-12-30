import { Loader2 } from "lucide-react";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-sm text-[#66786E]">
      <Loader2 size={22} className="animate-spin text-[#32724C]" />
      <span>{label}</span>
    </div>
  );
}
