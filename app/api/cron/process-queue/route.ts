import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSendingConfig } from "@/lib/sending/safety";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  if (Buffer.byteLength(authHeader) !== Buffer.byteLength(expected)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));
}

export async function POST(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = getSendingConfig();
  if (!config.sendingEnabled) {
    return NextResponse.json({
      processed: 0,
      skipped: true,
      reason: "EMAIL_SENDING_ENABLED is false (safe default).",
    });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 }
    );
  }

  const { data: jobs, error } = await admin
    .from("send_queue")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", new Date().toISOString())
    .order("scheduled_for", { ascending: true })
    .limit(25);

  if (error) {
    console.error("Queue fetch error:", error);
    return NextResponse.json({ error: "Failed to read send queue." }, { status: 500 });
  }

  let suppressed = 0;
  for (const job of jobs || []) {
    const { data: blocked } = await admin
      .from("suppression_list")
      .select("id")
      .eq("user_id", job.user_id)
      .ilike("email", job.to_email)
      .maybeSingle();

    if (blocked) {
      await admin
        .from("send_queue")
        .update({ status: "suppressed", last_error: "Recipient is on suppression list." })
        .eq("id", job.id);
      await admin.from("sending_logs").insert({
        user_id: job.user_id,
        campaign_id: job.campaign_id,
        to_email: job.to_email,
        event_type: "suppressed",
        details: "Skipped due to suppression list.",
      });
      suppressed += 1;
    }
  }

  return NextResponse.json({
    inspected: jobs?.length || 0,
    suppressed,
    sent: 0,
    note: "Provider dispatch requires connected & verified OAuth tokens.",
  });
}
