"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, Info, UserPlus } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [done, setDone] = useState(false);

  const configured = isSupabaseConfigured();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < 10) {
      setErrorMsg("Please choose a password with at least 10 characters.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase is not configured yet. Add your Supabase keys to .env.local to enable cloud accounts."
      );
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    setLoading(false);

    if (error) {
      setErrorMsg(error.message || "Could not create account.");
      return;
    }

    setDone(true);
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start organizing leads, drafts, and outreach campaigns."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#173D30] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {!configured && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#D4E8DA] bg-[#EAF5ED] p-3.5 text-xs text-[#244D38]">
          <Info size={16} className="mt-0.5 shrink-0" />
          <div>
            <strong>Local workspace mode:</strong> You can{" "}
            <Link href="/dashboard" className="font-semibold underline">
              explore the workspace
            </Link>{" "}
            right now before configuring Supabase.
          </div>
        </div>
      )}

      {done ? (
        <div className="py-4 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5ED] text-[#2A7B50]">
            <CheckCircle2 size={24} />
          </div>
          <h2 className="text-base font-bold text-[#14241E]">
            Check your email
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#66786E]">
            We sent a verification link to <strong>{email}</strong>. Click it to
            activate your ColdMail account and sign in.
          </p>
          <Link href="/login" className="mt-5 inline-block">
            <Button variant="secondary" size="sm">
              Back to Sign in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#14241E]">
              Full name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Morgan"
              className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#14241E]">
              Work email
            </label>
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#14241E]">
              Password
            </label>
            <div className="relative">
              <input
                required
                minLength={10}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 10 characters"
                className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#62B98B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full" size="lg">
            <UserPlus size={16} />
            Create account
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
