"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Mail } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase authentication is not configured yet.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);

    if (error) {
      setErrorMsg(error.message || "Could not send reset email.");
      return;
    }
    setSent(true);
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your email and we'll send you a password reset link."
      footer={
        <Link href="/login" className="font-semibold text-[#173D30] hover:underline">
          Back to Sign in
        </Link>
      }
    >
      {sent ? (
        <div className="py-4 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5ED] text-[#2A7B50]">
            <CheckCircle2 size={24} />
          </div>
          <p className="text-sm font-semibold text-[#14241E]">
            Reset link sent
          </p>
          <p className="mt-2 text-xs text-[#66786E]">
            If an account exists for <strong>{email}</strong>, check your inbox
            to reset your password.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Email address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full" size="lg">
            <Mail size={16} /> Send reset link
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
