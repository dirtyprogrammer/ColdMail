"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < 10) {
      setErrorMsg("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase authentication is not configured yet.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setErrorMsg(error.message || "Could not update password.");
      return;
    }

    router.push("/dashboard");
  }

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Choose a strong password for your ColdMail account."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            New password
          </label>
          <input
            required
            minLength={10}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 10 characters"
            className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Confirm new password
          </label>
          <input
            required
            minLength={10}
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter password"
            className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
          />
        </div>
        <Button type="submit" loading={loading} className="w-full" size="lg">
          <LockKeyhole size={16} /> Update password
        </Button>
      </form>
    </AuthCard>
  );
}
