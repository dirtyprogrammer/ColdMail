import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import {
  buildOAuthAuthorizeUrl,
  getOAuthStatus,
  type OAuthProviderKey,
} from "@/lib/oauth/providers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (provider !== "gmail" && provider !== "outlook") {
    return NextResponse.json({ error: "Unsupported OAuth provider." }, { status: 400 });
  }

  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  const status = getOAuthStatus().find((p) => p.provider === provider);
  if (!status?.configured) {
    return NextResponse.json(
      {
        error: `${provider} OAuth is not configured on this server.`,
        missingVars: status?.missingVars || [],
      },
      { status: 503 }
    );
  }

  const state = randomBytes(24).toString("base64url");
  const cookieStore = await cookies();
  cookieStore.set(`coldmail_oauth_state_${provider}`, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const url = buildOAuthAuthorizeUrl(provider as OAuthProviderKey, state);
  return NextResponse.redirect(url);
}
