import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { encryptSecret } from "@/lib/security/crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
};

type GoogleUserInfo = {
  email?: string;
  name?: string;
  email_verified?: boolean;
};

function settingsRedirect(origin: string, status: string) {
  return NextResponse.redirect(
    new URL(`/settings?oauth=${encodeURIComponent(status)}&provider=gmail`, origin)
  );
}

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const { searchParams, origin } = new URL(request.url);

  if (provider !== "gmail") {
    if (provider === "outlook") {
      return NextResponse.redirect(
        new URL("/settings?oauth=not_implemented&provider=outlook", origin)
      );
    }
    return NextResponse.json({ error: "Unsupported OAuth provider." }, { status: 400 });
  }

  if (searchParams.get("error")) {
    return settingsRedirect(origin, "denied");
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const cookieStore = await cookies();
  const cookieName = "coldmail_oauth_state_gmail";
  const expectedState = cookieStore.get(cookieName)?.value || "";
  cookieStore.delete(cookieName);

  const stateValid =
    Boolean(state && expectedState) &&
    Buffer.byteLength(state || "") === Buffer.byteLength(expectedState) &&
    timingSafeEqual(Buffer.from(state || ""), Buffer.from(expectedState));

  if (!code || !stateValid) {
    return settingsRedirect(origin, "invalid_state");
  }

  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.redirect(new URL("/login?next=/settings", origin));
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return settingsRedirect(origin, "server_not_configured");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri = process.env.GOOGLE_REDIRECT_URI?.trim();
  const encryptionKey = process.env.TOKEN_ENCRYPTION_KEY?.trim();

  if (!clientId || !clientSecret || !redirectUri || !encryptionKey) {
    return settingsRedirect(origin, "server_not_configured");
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    const tokens = (await tokenResponse.json()) as GoogleTokenResponse;
    if (!tokenResponse.ok || !tokens.access_token) {
      return settingsRedirect(origin, "token_exchange_failed");
    }

    const profileResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
        cache: "no-store",
      }
    );

    const profile = (await profileResponse.json()) as GoogleUserInfo;
    const email = profile.email?.trim().toLowerCase();

    if (!profileResponse.ok || !email || profile.email_verified !== true) {
      return settingsRedirect(origin, "profile_lookup_failed");
    }

    const { data: account, error: accountError } = await admin
      .from("email_accounts")
      .upsert(
        {
          user_id: auth.user.id,
          email,
          provider: "Gmail",
          display_name: profile.name || email,
          status: "demo",
        },
        { onConflict: "user_id,email" }
      )
      .select("id")
      .single();

    if (accountError || !account) {
      return settingsRedirect(origin, "account_storage_failed");
    }

    const expiresAt = new Date(
      Date.now() + Math.max(0, tokens.expires_in || 0) * 1000
    ).toISOString();

    // Google may omit refresh_token on later consents. Preserve the previously
    // stored encrypted refresh token rather than overwriting it with null.
    const { data: previousTokens } = await admin
      .from("email_account_tokens")
      .select("encrypted_refresh_token")
      .eq("account_id", account.id)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    const encryptedRefreshToken = tokens.refresh_token
      ? encryptSecret(tokens.refresh_token, encryptionKey)
      : previousTokens?.encrypted_refresh_token || null;

    const { error: tokenError } = await admin
      .from("email_account_tokens")
      .upsert(
        {
          account_id: account.id,
          user_id: auth.user.id,
          encrypted_access_token: encryptSecret(tokens.access_token, encryptionKey),
          encrypted_refresh_token: encryptedRefreshToken,
          token_expires_at: expiresAt,
          scopes: (tokens.scope || "").split(" ").filter(Boolean),
        },
        { onConflict: "account_id" }
      );

    if (tokenError) {
      return settingsRedirect(origin, "token_storage_failed");
    }

    const { error: activateError } = await admin
      .from("email_accounts")
      .update({ status: "connected", last_synced_at: new Date().toISOString() })
      .eq("id", account.id)
      .eq("user_id", auth.user.id);

    if (activateError) {
      return settingsRedirect(origin, "account_activation_failed");
    }

    return settingsRedirect(origin, "connected");
  } catch {
    // Do not log OAuth codes, access tokens, refresh tokens, or provider responses.
    return settingsRedirect(origin, "connection_failed");
  }
}
