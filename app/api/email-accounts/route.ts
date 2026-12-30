import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("email_accounts")
    .select("id, email, provider, status, is_default, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Could not load email accounts." },
      { status: 500 }
    );
  }

  return NextResponse.json({ accounts: data || [] }, {
    headers: { "Cache-Control": "no-store" },
  });
}
