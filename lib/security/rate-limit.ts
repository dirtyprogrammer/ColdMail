interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Fixed-window in-memory rate limiter suitable for single-instance or dev protection.
 * For multi-region production traffic, pair with Upstash Redis / Vercel KV or Postgres rate limits.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  nowMs: number = Date.now()
): RateLimitResult {
  const existing = buckets.get(key);

  if (!existing || nowMs >= existing.resetAt) {
    const nextBucket: RateLimitBucket = {
      count: 1,
      resetAt: nowMs + windowMs,
    };
    buckets.set(key, nextBucket);
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt: nextBucket.resetAt,
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;
  buckets.set(key, existing);
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
