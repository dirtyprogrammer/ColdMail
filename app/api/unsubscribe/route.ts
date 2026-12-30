import { NextResponse } from "next/server";
import { verifyUnsubscribeToken } from "@/lib/security/unsubscribe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

async function processUnsubscribe(token: string) {
  const payload = verifyUnsubscribeToken(token);
  if (!payload) {
    return { ok: false as const, status: 400, message: "Invalid or expired unsubscribe link." };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      ok: true as const,
      email: payload.email,
      persisted: false,
    };
  }

  await admin.from("suppression_list").upsert(
    {
      user_id: payload.userId,
      email: payload.email,
      reason: "unsubscribed",
      source: "one-click-link",
    },
    { onConflict: "user_id,email" }
  );

  await admin
    .from("leads")
    .update({ status: "unsubscribed" })
    .eq("user_id", payload.userId)
    .ilike("email", payload.email);

  if (payload.campaignId) {
    await admin.from("sending_logs").insert({
      user_id: payload.userId,
      campaign_id: payload.campaignId,
      to_email: payload.email,
      event_type: "unsubscribed",
      details: "Recipient unsubscribed via signed link.",
    });
  }

  return { ok: true as const, email: payload.email, persisted: true };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") || "";
  const result = await processUnsubscribe(token);

  if (!result.ok) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:sans-serif;padding:48px;background:#F5F7F5;color:#14241E"><h1>Invalid unsubscribe link</h1><p>${result.message}</p></body></html>`,
      { status: result.status, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  return new NextResponse(
    `<!doctype html><html><body style="font-family:sans-serif;padding:48px;background:#F5F7F5;color:#14241E"><h1>You have been unsubscribed</h1><p>${result.email} will no longer receive outreach messages.</p></body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

// RFC 8058 One-Click Unsubscribe support
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") || "";
  const result = await processUnsubscribe(token);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
  return NextResponse.json({ unsubscribed: true, email: result.email });
}
