import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";

const recipientSchema = z.object({
  leadIds: z.array(z.string().uuid()).max(500),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { id: campaignId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = recipientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid list of recipient IDs." }, { status: 400 });
  }

  const requestedIds = [...new Set(parsed.data.leadIds)];
  const { data: campaign, error: campaignError } = await auth.supabase
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (campaignError || !campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  let eligibleLeads: Array<{ id: string; email: string; status: string }> = [];
  if (requestedIds.length > 0) {
    const { data, error } = await auth.supabase
      .from("leads")
      .select("id, email, status")
      .eq("user_id", auth.user.id)
      .in("id", requestedIds);

    if (error) {
      console.error("Campaign recipient validation failed:", error);
      return NextResponse.json({ error: "Could not validate recipients." }, { status: 500 });
    }
    eligibleLeads = data || [];
  }

  const { data: suppressionRows, error: suppressionError } = await auth.supabase
    .from("suppression_list")
    .select("email")
    .eq("user_id", auth.user.id);

  if (suppressionError) {
    console.error("Campaign suppression check failed:", suppressionError);
    return NextResponse.json({ error: "Could not check the suppression list." }, { status: 500 });
  }

  const suppressedEmails = new Set((suppressionRows || []).map((row) => row.email.toLowerCase()));
  const eligible = eligibleLeads.filter(
    (lead) => lead.status !== "unsubscribed" &&
      lead.status !== "bounced" &&
      !suppressedEmails.has(lead.email.toLowerCase())
  );
  const eligibleIds = eligible.map((lead) => lead.id);
  const { data: currentRows, error: currentError } = await auth.supabase
    .from("campaign_recipients")
    .select("lead_id")
    .eq("campaign_id", campaignId)
    .eq("user_id", auth.user.id);

  if (currentError) {
    return NextResponse.json({ error: "Could not load current recipients." }, { status: 500 });
  }

  const keep = new Set(eligibleIds);
  const removeIds = (currentRows || [])
    .map((row) => row.lead_id)
    .filter((leadId) => !keep.has(leadId));

  if (removeIds.length > 0) {
    const { error } = await auth.supabase
      .from("campaign_recipients")
      .delete()
      .eq("campaign_id", campaignId)
      .eq("user_id", auth.user.id)
      .in("lead_id", removeIds);
    if (error) {
      return NextResponse.json({ error: "Could not update campaign recipients." }, { status: 500 });
    }
  }

  if (eligibleIds.length > 0) {
    const { error } = await auth.supabase
      .from("campaign_recipients")
      .upsert(
        eligible.map((lead) => ({
          user_id: auth.user.id,
          campaign_id: campaignId,
          lead_id: lead.id,
          status: "pending",
        })),
        { onConflict: "campaign_id,lead_id", ignoreDuplicates: true }
      );
    if (error) {
      console.error("Campaign recipient save failed:", error);
      return NextResponse.json({ error: "Could not save campaign recipients." }, { status: 500 });
    }
  }

  return NextResponse.json({
    recipientIds: eligibleIds,
    excludedCount: requestedIds.length - eligibleIds.length,
    message: requestedIds.length === eligibleIds.length
      ? "Recipients saved."
      : "Some contacts were excluded because they are unsubscribed, bounced, suppressed, or not owned by this account.",
  });
}
