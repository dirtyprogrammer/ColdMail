import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function DELETE(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  let body: { confirmation?: string } = {};
  try {
    body = (await request.json()) as { confirmation?: string };
  } catch {
    return NextResponse.json(
      { error: "Please send confirmation JSON." },
      { status: 400 }
    );
  }

  if (body.confirmation !== "DELETE") {
    return NextResponse.json(
      { error: 'Please confirm deletion by sending confirmation: "DELETE".' },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "Server account deletion requires SUPABASE_SERVICE_ROLE_KEY to be configured.",
      },
      { status: 503 }
    );
  }

  // ON DELETE CASCADE removes profile, leads, campaigns, sequences, templates, drafts, tokens, logs, etc.
  const { error } = await admin.auth.admin.deleteUser(auth.user.id);
  if (error) {
    console.error("Account deletion failed:", error);
    return NextResponse.json(
      { error: "Could not delete account. Please contact support." },
      { status: 500 }
    );
  }

  await auth.supabase.auth.signOut();

  return NextResponse.json({ deleted: true });
}
