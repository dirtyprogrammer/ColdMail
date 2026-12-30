import { NextResponse } from "next/server";
import { getOAuthStatus } from "@/lib/oauth/providers";

export async function GET() {
  return NextResponse.json({ providers: getOAuthStatus() });
}
