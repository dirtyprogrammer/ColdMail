import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { getConfiguredAiProvider } from "@/lib/ai";
import { getOAuthStatus } from "@/lib/oauth/providers";
import { getSendingConfig } from "@/lib/sending/safety";

export async function GET() {
  const aiProvider = getConfiguredAiProvider();
  const sending = getSendingConfig();
  const oauth = getOAuthStatus().map((p) => ({
    provider: p.provider,
    configured: p.configured,
  }));

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      databaseConfigured: isSupabaseConfigured(),
      adminConfigured: isSupabaseAdminConfigured(),
      aiProvider: aiProvider.name,
      sendingEnabled: sending.sendingEnabled,
      oauth,
    },
  });
}
