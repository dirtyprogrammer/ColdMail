import { NextResponse } from "next/server";
import { generateEmailDrafts } from "@/lib/ai";
import { generateEmailSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    let rateLimitKey = `ai:ip:${getClientIp(request)}`;

    // Enforce authentication whenever Supabase Auth is configured
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

      if (!user) {
        return NextResponse.json(
          { error: "Please sign in to generate AI emails." },
          { status: 401 }
        );
      }
      rateLimitKey = `ai:user:${user.id}`;
    }

    // 20 generations per 10 minutes per user/IP
    const limit = checkRateLimit(rateLimitKey, 20, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: "Too many generation requests. Please wait a few minutes and try again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))
            ),
          },
        }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = generateEmailSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Please check your email writer inputs.",
          issues: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const result = await generateEmailDrafts(parsed.data);

    // Record usage when Supabase is connected (non-blocking best-effort)
    if (isSupabaseConfigured()) {
      try {
        const supabase = await createSupabaseServerClient();
        const {
          data: { user },
        } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
        if (supabase && user) {
          const month = new Date().toISOString().slice(0, 7);
          await supabase.from("usage_records").insert({
            user_id: user.id,
            metric: "ai_generation",
            quantity: 1,
            period_month: month,
            metadata: { provider: result.provider, model: result.model },
          });
        }
      } catch (err) {
        console.warn("Could not log AI usage metric:", err);
      }
    }

    return NextResponse.json(result, {
      headers: {
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    });
  } catch (error) {
    console.error("POST /api/generate-email error:", error);
    return NextResponse.json(
      { error: "Something went wrong while generating emails. Please try again." },
      { status: 500 }
    );
  }
}
