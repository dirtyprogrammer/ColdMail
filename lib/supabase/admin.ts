import { createClient } from "@supabase/supabase-js";
import { getSupabaseUrl, isSupabaseAdminConfigured } from "./config";

/**
 * SERVER-ONLY Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import this file from Client Components!
 */
export function createSupabaseAdminClient() {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }
  return createClient(
    getSupabaseUrl(),
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
