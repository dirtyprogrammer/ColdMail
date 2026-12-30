import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { createDraftSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("email_drafts")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to load drafts." }, { status: 500 });
  }

  return NextResponse.json({ drafts: data || [] });
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid draft data." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("email_drafts")
    .insert({
      user_id: auth.user.id,
      title: parsed.data.title,
      subject: parsed.data.subject,
      email: parsed.data.email,
      recipient: parsed.data.recipient,
      company: parsed.data.company,
      email_purpose: parsed.data.emailPurpose,
      tone: parsed.data.tone,
      length: parsed.data.length,
      provider: parsed.data.provider,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to save draft." }, { status: 500 });
  }

  return NextResponse.json({ draft: data }, { status: 201 });
}
