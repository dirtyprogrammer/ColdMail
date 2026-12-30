import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type AdminClient = NonNullable<ReturnType<typeof createSupabaseAdminClient>>;

type GoogleRefreshResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
};

type GoogleSendResponse = {
  id?: string;
};

type GoogleApiErrorResponse = {
  error?: string | { code?: number; message?: string; status?: string };
};

export type GmailTestSendResult =
  | { ok: true; messageId: string }
  | {
      ok: false;
      code:
        | "ACCOUNT_NOT_FOUND"
        | "ACCOUNT_NOT_CONNECTED"
        | "TOKEN_NOT_FOUND"
        | "SCOPE_MISSING"
        | "REFRESH_NOT_AVAILABLE"
        | "TOKEN_REFRESH_FAILED"
        | "TOKEN_STORAGE_FAILED"
        | "SEND_FAILED";
    };

const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

async function getValidAccessToken(
  admin: AdminClient,
  userId: string,
  accountId: string,
  encryptedAccessToken: string,
  encryptedRefreshToken: string | null,
  tokenExpiresAt: string | null
): Promise<{ accessToken: string } | { error: "REFRESH_NOT_AVAILABLE" | "TOKEN_REFRESH_FAILED" | "TOKEN_STORAGE_FAILED" }> {
  const expiresAt = tokenExpiresAt ? new Date(tokenExpiresAt).getTime() : 0;
  if (expiresAt > Date.now() + 60_000) {
    try {
      return { accessToken: decryptSecret(encryptedAccessToken) };
    } catch {
      return { error: "TOKEN_REFRESH_FAILED" };
    }
  }

  if (!encryptedRefreshToken) {
    return { error: "REFRESH_NOT_AVAILABLE" };
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return { error: "TOKEN_REFRESH_FAILED" };
  }

  try {
    const refreshToken = decryptSecret(encryptedRefreshToken);
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
    });

    const refreshed = (await response.json()) as GoogleRefreshResponse;
    if (!response.ok || !refreshed.access_token) {
      console.error("ColdMail Gmail token refresh failed", { status: response.status });
      return { error: "TOKEN_REFRESH_FAILED" };
    }

    const expiresAtNext = new Date(
      Date.now() + Math.max(0, refreshed.expires_in || 0) * 1000
    ).toISOString();

    const { error } = await admin
      .from("email_account_tokens")
      .update({
        encrypted_access_token: encryptSecret(refreshed.access_token),
        encrypted_refresh_token: refreshed.refresh_token
          ? encryptSecret(refreshed.refresh_token)
          : encryptedRefreshToken,
        token_expires_at: expiresAtNext,
        ...(refreshed.scope
          ? { scopes: refreshed.scope.split(" ").filter(Boolean) }
          : {}),
      })
      .eq("account_id", accountId)
      .eq("user_id", userId);

    if (error) {
      console.error("ColdMail could not store refreshed Gmail authorization", {
        code: error.code,
      });
      return { error: "TOKEN_STORAGE_FAILED" };
    }
    return { accessToken: refreshed.access_token };
  } catch (error) {
    console.error("ColdMail Gmail token refresh request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { error: "TOKEN_REFRESH_FAILED" };
  }
}

export async function sendGmailSelfTest(
  userId: string,
  accountId: string
): Promise<GmailTestSendResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, code: "TOKEN_NOT_FOUND" };

  const { data: account, error: accountError } = await admin
    .from("email_accounts")
    .select("id,email,provider,status")
    .eq("id", accountId)
    .eq("user_id", userId)
    .maybeSingle();

  if (accountError || !account) {
    return { ok: false, code: "ACCOUNT_NOT_FOUND" };
  }
  if (
    account.provider?.toLowerCase() !== "gmail" ||
    account.status !== "connected" ||
    !account.email
  ) {
    return { ok: false, code: "ACCOUNT_NOT_CONNECTED" };
  }

  const { data: tokenRow, error: tokenError } = await admin
    .from("email_account_tokens")
    .select(
      "encrypted_access_token,encrypted_refresh_token,token_expires_at,scopes"
    )
    .eq("account_id", accountId)
    .eq("user_id", userId)
    .maybeSingle();

  if (tokenError || !tokenRow?.encrypted_access_token) {
    return { ok: false, code: "TOKEN_NOT_FOUND" };
  }

  const scopes = Array.isArray(tokenRow.scopes) ? tokenRow.scopes : [];
  if (!scopes.includes(GMAIL_SEND_SCOPE)) {
    return { ok: false, code: "SCOPE_MISSING" };
  }

  const tokenResult = await getValidAccessToken(
    admin,
    userId,
    accountId,
    tokenRow.encrypted_access_token,
    tokenRow.encrypted_refresh_token,
    tokenRow.token_expires_at
  );
  if ("error" in tokenResult) {
    return { ok: false, code: tokenResult.error };
  }

  // This test is intentionally restricted to the connected account's own address.
  const recipient = String(account.email).trim().toLowerCase();
  const subject = "ColdMail Gmail connection test";
  const body =
    "This is a test message from ColdMail. Your connected Gmail account can send email.";

  const mimeMessage = [
    `To: ${recipient}`,
    `From: ${recipient}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    body,
  ].join("\r\n");

  try {
    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenResult.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          raw: Buffer.from(mimeMessage, "utf8").toString("base64url"),
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const providerError = (await response.json().catch(() => ({}))) as GoogleApiErrorResponse;
      const details =
        typeof providerError.error === "string"
          ? providerError.error
          : providerError.error?.status || providerError.error?.message || "UnknownGoogleError";
      console.error("ColdMail Gmail self-test send rejected", {
        status: response.status,
        providerError: details,
      });
      return { ok: false, code: "SEND_FAILED" };
    }

    const result = (await response.json()) as GoogleSendResponse;
    if (!result.id) {
      console.error("ColdMail Gmail self-test returned no message ID");
      return { ok: false, code: "SEND_FAILED" };
    }
    return { ok: true, messageId: result.id };
  } catch (error) {
    console.error("ColdMail Gmail self-test request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { ok: false, code: "SEND_FAILED" };
  }
}
