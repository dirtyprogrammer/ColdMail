import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { createTemplateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("email_templates")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to load templates." }, { status: 500 });
  }

  return NextResponse.json({ templates: data || [] });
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

  const parsed = createTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid template data." },
      { status: 400 }
    );
  }

  const variables = Array.from(
    new Set(
      (`${parsed.data.subject} ${parsed.data.content}`.match(/\{\{[\w.]+\}\}/g) || [])
    )
  );

  const { data, error } = await auth.supabase
    .from("email_templates")
    .insert({
      user_id: auth.user.id,
      name: parsed.data.name,
      category: parsed.data.category,
      subject: parsed.data.subject,
      content: parsed.data.content,
      variables,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to create template." }, { status: 500 });
  }

  return NextResponse.json({ template: data }, { status: 201 });
}
