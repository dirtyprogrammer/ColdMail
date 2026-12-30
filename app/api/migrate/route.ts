import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import {
  createCampaignSchema,
  createDraftSchema,
  createLeadSchema,
  createTemplateSchema,
  migrationPayloadSchema,
} from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = migrationPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid migration payload." }, { status: 400 });
  }

  const summary = {
    leadsImported: 0,
    campaignsImported: 0,
    templatesImported: 0,
    draftsImported: 0,
    skipped: 0,
  };

  for (const raw of parsed.data.leads) {
    const check = createLeadSchema.safeParse(raw);
    if (!check.success) {
      summary.skipped += 1;
      continue;
    }
    const { error } = await auth.supabase.from("leads").upsert(
      {
        user_id: auth.user.id,
        name: check.data.name,
        email: check.data.email,
        company: check.data.company,
        status: check.data.status,
        tags: check.data.tags,
        notes: check.data.notes,
      },
      { onConflict: "user_id,email", ignoreDuplicates: true }
    );
    if (!error) summary.leadsImported += 1;
    else summary.skipped += 1;
  }

  for (const raw of parsed.data.campaigns) {
    const check = createCampaignSchema.safeParse(raw);
    if (!check.success) {
      summary.skipped += 1;
      continue;
    }
    const { error } = await auth.supabase.from("campaigns").insert({
      user_id: auth.user.id,
      name: check.data.name,
      description: check.data.description,
      status: check.data.status,
    });
    if (!error) summary.campaignsImported += 1;
    else summary.skipped += 1;
  }

  for (const raw of parsed.data.templates) {
    const check = createTemplateSchema.safeParse(raw);
    if (!check.success) {
      summary.skipped += 1;
      continue;
    }
    const { error } = await auth.supabase.from("email_templates").insert({
      user_id: auth.user.id,
      name: check.data.name,
      category: check.data.category,
      subject: check.data.subject,
      content: check.data.content,
    });
    if (!error) summary.templatesImported += 1;
    else summary.skipped += 1;
  }

  for (const raw of parsed.data.drafts) {
    const check = createDraftSchema.safeParse(raw);
    if (!check.success) {
      summary.skipped += 1;
      continue;
    }
    const { error } = await auth.supabase.from("email_drafts").insert({
      user_id: auth.user.id,
      title: check.data.title,
      subject: check.data.subject,
      email: check.data.email,
    });
    if (!error) summary.draftsImported += 1;
    else summary.skipped += 1;
  }

  return NextResponse.json({ summary });
}
