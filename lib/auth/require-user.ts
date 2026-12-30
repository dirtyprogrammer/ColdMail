import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthCheckResult =
  | { ok: true; user: User; supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>> }
  | { ok: false; response: NextResponse };

export async function requireAuthenticatedUser(): Promise<AuthCheckResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable backend persistence.",
          code: "SUPABASE_NOT_CONFIGURED",
        },
        { status: 503 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database client unavailable." },
        { status: 503 }
      ),
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  return { ok: true, user, supabase };
}
