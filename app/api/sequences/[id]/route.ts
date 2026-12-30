import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { updateSequenceSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateSequenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid sequence update." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;

  if (Object.keys(updates).length > 0) {
    const { error } = await auth.supabase
      .from("email_sequences")
      .update(updates)
      .eq("id", id)
      .eq("user_id", auth.user.id);
    if (error) {
      return NextResponse.json({ error: "Sequence not found." }, { status: 404 });
    }
  }

  if (parsed.data.emailSteps) {
    await auth.supabase
      .from("sequence_steps")
      .delete()
      .eq("sequence_id", id)
      .eq("user_id", auth.user.id);

    if (parsed.data.emailSteps.length > 0) {
      await auth.supabase.from("sequence_steps").insert(
        parsed.data.emailSteps.map((s, idx) => ({
          user_id: auth.user.id,
          sequence_id: id,
          step_order: idx,
          subject: s.subject,
          content: s.content,
          delay_days: s.delay,
        }))
      );
    }
  }

  return NextResponse.json({ updated: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("email_sequences")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json({ error: "Failed to delete sequence." }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
