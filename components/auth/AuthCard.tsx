import Link from "next/link";
import { Mail } from "lucide-react";
import type { ReactNode } from "react";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F5F7F5] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#14241E]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173D30] text-[#B9F1D1]">
            <Mail size={21} />
          </span>
          <span>
            ColdMail<span className="text-[#62B98B]">.</span>
          </span>
        </Link>

        <div className="rounded-2xl border border-[#E5ECE6] bg-white p-7 shadow-sm">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold text-[#14241E]">{title}</h1>
            <p className="mt-1.5 text-xs text-[#66786E]">{subtitle}</p>
          </div>
          {children}
        </div>

        {footer && (
          <div className="mt-6 text-center text-xs text-[#66786E]">{footer}</div>
        )}
      </div>
    </div>
  );
}
