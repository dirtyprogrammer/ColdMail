export type OAuthProviderKey = "gmail" | "outlook";

export interface OAuthProviderStatus {
  provider: OAuthProviderKey;
  label: string;
  configured: boolean;
  missingVars: string[];
}

export function getOAuthStatus(): OAuthProviderStatus[] {
  const gmailMissing = [
    !process.env.GOOGLE_CLIENT_ID && "GOOGLE_CLIENT_ID",
    !process.env.GOOGLE_CLIENT_SECRET && "GOOGLE_CLIENT_SECRET",
    !process.env.GOOGLE_REDIRECT_URI && "GOOGLE_REDIRECT_URI",
    !process.env.TOKEN_ENCRYPTION_KEY && "TOKEN_ENCRYPTION_KEY",
  ].filter(Boolean) as string[];

  const outlookMissing = [
    !process.env.MICROSOFT_CLIENT_ID && "MICROSOFT_CLIENT_ID",
    !process.env.MICROSOFT_CLIENT_SECRET && "MICROSOFT_CLIENT_SECRET",
    !process.env.MICROSOFT_REDIRECT_URI && "MICROSOFT_REDIRECT_URI",
    !process.env.TOKEN_ENCRYPTION_KEY && "TOKEN_ENCRYPTION_KEY",
  ].filter(Boolean) as string[];

  return [
    {
      provider: "gmail",
      label: "Gmail (Google OAuth 2.0)",
      configured: gmailMissing.length === 0,
      missingVars: gmailMissing,
    },
    {
      provider: "outlook",
      label: "Microsoft Outlook (Graph OAuth 2.0)",
      configured: outlookMissing.length === 0,
      missingVars: outlookMissing,
    },
  ];
}

export function buildOAuthAuthorizeUrl(
  provider: OAuthProviderKey,
  state: string
): string {
  if (provider === "gmail") {
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      redirect_uri: process.env.GOOGLE_REDIRECT_URI || "",
      response_type: "code",
      scope: "openid email profile https://www.googleapis.com/auth/gmail.send",
      access_type: "offline",
      prompt: "consent",
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const params = new URLSearchParams({
    client_id: process.env.MICROSOFT_CLIENT_ID || "",
    redirect_uri: process.env.MICROSOFT_REDIRECT_URI || "",
    response_type: "code",
    scope: "openid email profile offline_access Mail.Send User.Read",
    response_mode: "query",
    state,
  });
  return `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?${params.toString()}`;
}
