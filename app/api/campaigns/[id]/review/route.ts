import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { id: campaignId } = await context.params;
  const { data: campaign, error: campaignError } = await auth.supabase
    .from("campaigns")
    .select("id, name, email_account_id")
    .eq("id", campaignId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (campaignError || !campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const { data: recipientRows, error: recipientError } = await auth.supabase
    .from("campaign_recipients")
    .select("lead_id, status")
    .eq("campaign_id", campaignId)
    .eq("user_id", auth.user.id);

  if (recipientError) {
    return NextResponse.json({ error: "Could not load campaign recipients." }, { status: 500 });
  }

  const leadIds = (recipientRows || []).map((row) => row.lead_id);
  const [{ data: leads, error: leadsError }, { data: suppressionRows, error: suppressionError }, { data: accounts, error: accountsError }] = await Promise.all([
    leadIds.length
      ? auth.supabase.from("leads").select("id, name, email, status").eq("user_id", auth.user.id).in("id", leadIds)
      : Promise.resolve({ data: [], error: null }),
    auth.supabase.from("suppression_list").select("email").eq("user_id", auth.user.id),
    auth.supabase.from("email_accounts").select("id, email, provider, status, is_default").eq("user_id", auth.user.id).order("created_at", { ascending: false }),
  ]);

  if (leadsError || suppressionError || accountsError) {
    return NextResponse.json({ error: "Could not complete the campaign review." }, { status: 500 });
  }

  const suppressed = new Set((suppressionRows || []).map((row) => row.email.toLowerCase()));
  const recipients = (leads || []).map((lead) => ({
    id: lead.id,
    name: lead.name,
    email: lead.email,
    status: lead.status,
    eligibleBySuppressionChecks: lead.status !== "unsubscribed" &&
      lead.status !== "bounced" &&
      !suppressed.has(lead.email.toLowerCase()),
  }));

  const selectedAccount = (accounts || []).find((account) => account.id === campaign.email_account_id) || null;

  return NextResponse.json({
    campaign: { id: campaign.id, name: campaign.name },
    recipients,
    selectedAccount,
    accounts: accounts || [],
    sendingEnabled: process.env.EMAIL_SENDING_ENABLED === "true",
    permissionTrackingAvailable: false,
  }, { headers: { "Cache-Control": "no-store" } });
}
