import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { createSequenceSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("email_sequences")
    .select("*, sequence_steps(id, step_order, subject, content, delay_days)")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to load sequences." }, { status: 500 });
  }

  return NextResponse.json({ sequences: data || [] });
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

  const parsed = createSequenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid sequence data." },
      { status: 400 }
    );
  }

  const { data: seq, error } = await auth.supabase
    .from("email_sequences")
    .insert({
      user_id: auth.user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      status: parsed.data.status,
    })
    .select()
    .single();

  if (error || !seq) {
    return NextResponse.json({ error: "Failed to create sequence." }, { status: 500 });
  }

  const steps = parsed.data.emailSteps?.length
    ? parsed.data.emailSteps
    : [{ subject: "Introduction", content: "", delay: 0 }];

  await auth.supabase.from("sequence_steps").insert(
    steps.map((s, idx) => ({
      user_id: auth.user.id,
      sequence_id: seq.id,
      step_order: idx,
      subject: s.subject,
      content: s.content,
      delay_days: s.delay,
    }))
  );

  return NextResponse.json({ sequence: seq }, { status: 201 });
}
