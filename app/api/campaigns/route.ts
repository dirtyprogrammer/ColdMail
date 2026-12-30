import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { createCampaignSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("campaigns")
    .select("*, campaign_recipients(count)")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("GET /api/campaigns error:", error);
    return NextResponse.json({ error: "Failed to load campaigns." }, { status: 500 });
  }

  return NextResponse.json({ campaigns: data || [] });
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

  const parsed = createCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid campaign data." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("campaigns")
    .insert({
      user_id: auth.user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      status: parsed.data.status,
      sequence_id: parsed.data.sequenceId ?? null,
      email_account_id: parsed.data.emailAccountId ?? null,
      ...(parsed.data.scheduleConfig ? { schedule_config: parsed.data.scheduleConfig } : {}),
    })
    .select()
    .single();

  if (error) {
    console.error("POST /api/campaigns error:", error);
    return NextResponse.json({ error: "Failed to create campaign." }, { status: 500 });
  }

  await auth.supabase.from("activities").insert({
    user_id: auth.user.id,
    title: "New campaign created",
    description: `${data.name} was created.`,
    type: "campaign",
    entity_type: "campaign",
    entity_id: data.id,
  });

  return NextResponse.json({ campaign: data }, { status: 201 });
}
