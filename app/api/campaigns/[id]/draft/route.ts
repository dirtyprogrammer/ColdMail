import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";

const campaignDraftSchema = z.object({
  subject: z.string().trim().max(300),
  body: z.string().trim().max(25000),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { data: campaign, error: campaignError } = await auth.supabase
    .from("campaigns")
    .select("id")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (campaignError || !campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const { data, error } = await auth.supabase
    .from("email_drafts")
    .select("id, subject, email, updated_at")
    .eq("campaign_id", id)
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Campaign draft load failed:", error);
    return NextResponse.json({ error: "Failed to load campaign draft." }, { status: 500 });
  }

  return NextResponse.json({
    draft: data
      ? { id: data.id, subject: data.subject || "", body: data.email || "", updatedAt: data.updated_at }
      : null,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = campaignDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid campaign draft." },
      { status: 400 }
    );
  }

  const { data: campaign, error: campaignError } = await auth.supabase
    .from("campaigns")
    .select("id, name")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (campaignError || !campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const { data: existing, error: lookupError } = await auth.supabase
    .from("email_drafts")
    .select("id")
    .eq("campaign_id", id)
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    console.error("Campaign draft lookup failed:", lookupError);
    return NextResponse.json({ error: "Could not save campaign draft." }, { status: 500 });
  }

  const draftValues = {
    title: `${campaign.name} campaign email`,
    subject: parsed.data.subject,
    email: parsed.data.body,
    campaign_id: id,
  };

  const query = existing
    ? auth.supabase
        .from("email_drafts")
        .update(draftValues)
        .eq("id", existing.id)
        .eq("user_id", auth.user.id)
    : auth.supabase
        .from("email_drafts")
        .insert({ ...draftValues, user_id: auth.user.id });

  const { data, error } = await query
    .select("id, subject, email, updated_at")
    .single();

  if (error || !data) {
    console.error("Campaign draft save failed:", error);
    return NextResponse.json({ error: "Failed to save campaign draft." }, { status: 500 });
  }

  return NextResponse.json({
    draft: { id: data.id, subject: data.subject || "", body: data.email || "", updatedAt: data.updated_at },
  });
}
