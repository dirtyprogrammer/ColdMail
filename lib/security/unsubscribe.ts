import { createHmac, timingSafeEqual } from "node:crypto";

export interface UnsubscribePayload {
  userId: string;
  email: string;
  campaignId?: string;
}

function getUnsubscribeSecret(secretOverride?: string): string {
  const secret = secretOverride ?? process.env.UNSUBSCRIBE_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "UNSUBSCRIBE_SECRET must be set to a random string of at least 16 characters."
    );
  }
  return secret.trim();
}

export function createUnsubscribeToken(
  payload: UnsubscribePayload,
  secretOverride?: string
): string {
  const secret = getUnsubscribeSecret(secretOverride);
  const encoded = Buffer.from(
    JSON.stringify({
      u: payload.userId,
      e: payload.email.trim().toLowerCase(),
      c: payload.campaignId || undefined,
    }),
    "utf8"
  ).toString("base64url");

  const signature = createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  return `${encoded}.${signature}`;
}

export function verifyUnsubscribeToken(
  token: string,
  secretOverride?: string
): UnsubscribePayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, signature] = parts;
    const secret = getUnsubscribeSecret(secretOverride);

    const expected = createHmac("sha256", secret)
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { u?: string; e?: string; c?: string };

    if (!parsed.u || !parsed.e) return null;
    return {
      userId: parsed.u,
      email: parsed.e.trim().toLowerCase(),
      campaignId: parsed.c,
    };
  } catch {
    return null;
  }
}
