import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const uid = auth.user.id;
  const [profile, leads, campaigns, sequences, templates, drafts, activities, suppression] =
    await Promise.all([
      auth.supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      auth.supabase.from("leads").select("*").eq("user_id", uid),
      auth.supabase.from("campaigns").select("*").eq("user_id", uid),
      auth.supabase.from("email_sequences").select("*, sequence_steps(*)").eq("user_id", uid),
      auth.supabase.from("email_templates").select("*").eq("user_id", uid),
      auth.supabase.from("email_drafts").select("*").eq("user_id", uid),
      auth.supabase.from("activities").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(500),
      auth.supabase.from("suppression_list").select("*").eq("user_id", uid),
    ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    account: { id: auth.user.id, email: auth.user.email },
    profile: profile.data,
    leads: leads.data || [],
    campaigns: campaigns.data || [],
    sequences: sequences.data || [],
    templates: templates.data || [],
    drafts: drafts.data || [],
    activities: activities.data || [],
    suppressionList: suppression.data || [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="ColdMail-Account-Export.json"',
      "Cache-Control": "no-store",
    },
  });
}
