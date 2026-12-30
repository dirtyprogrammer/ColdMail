import { createHash } from "node:crypto";

export interface SendingConfig {
  sendingEnabled: boolean;
  defaultDailyLimit: number;
  maxRetries: number;
}

export function getSendingConfig(): SendingConfig {
  return {
    // Safe default: bulk sending is ALWAYS disabled unless explicitly opted in.
    sendingEnabled: process.env.EMAIL_SENDING_ENABLED === "true",
    defaultDailyLimit: 25,
    maxRetries: 3,
  };
}

/**
 * Deterministic idempotency key to prevent duplicate email sends for the same campaign step & recipient.
 */
export function buildSendIdempotencyKey(
  campaignId: string,
  leadId: string,
  stepOrder: number
): string {
  const raw = `${campaignId}:${leadId}:${stepOrder}`;
  return createHash("sha256").update(raw).digest("hex");
}

export function isEmailSuppressed(
  email: string,
  suppressionEmails: Iterable<string>
): boolean {
  const normalized = email.trim().toLowerCase();
  for (const item of suppressionEmails) {
    if (item.trim().toLowerCase() === normalized) {
      return true;
    }
  }
  return false;
}

export function computeBackoffDelayMs(attempt: number): number {
  const baseMs = 60_000; // 1 minute
  const maxMs = 60 * 60_000; // 1 hour
  return Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempt - 1)));
}

export function canSendWithAccountLimit(
  sentToday: number,
  dailyLimit: number
): boolean {
  return dailyLimit > 0 && sentToday < dailyLimit;
}
