import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { createLeadSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50)));
  const offset = (page - 1) * limit;

  let query = auth.supabase
    .from("leads")
    .select("*", { count: "exact" })
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  if (search) {
    const safe = search.replace(/[%_,]/g, "");
    query = query.or(
      `name.ilike.%${safe}%,email.ilike.%${safe}%,company.ilike.%${safe}%`
    );
  }

  const { data, error, count } = await query;
  if (error) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json({ error: "Failed to load leads." }, { status: 500 });
  }

  return NextResponse.json({
    leads: data || [],
    pagination: { page, limit, total: count ?? 0 },
  });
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

  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lead data." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("leads")
    .insert({
      user_id: auth.user.id,
      name: parsed.data.name,
      email: parsed.data.email,
      company: parsed.data.company,
      job_title: parsed.data.jobTitle,
      phone: parsed.data.phone,
      website: parsed.data.website,
      status: parsed.data.status,
      tags: parsed.data.tags,
      notes: parsed.data.notes,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "A lead with this email address already exists." },
        { status: 409 }
      );
    }
    console.error("POST /api/leads error:", error);
    return NextResponse.json({ error: "Failed to create lead." }, { status: 500 });
  }

  await auth.supabase.from("activities").insert({
    user_id: auth.user.id,
    title: "New lead added",
    description: `${data.name} from ${data.company} was added.`,
    type: "lead",
    entity_type: "lead",
    entity_id: data.id,
  });

  return NextResponse.json({ lead: data }, { status: 201 });
}
