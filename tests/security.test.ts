import { describe, expect, it } from "vitest";
import { encryptSecret, decryptSecret } from "@/lib/security/crypto";
import {
  createUnsubscribeToken,
  verifyUnsubscribeToken,
} from "@/lib/security/unsubscribe";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/security/rate-limit";

const TEST_KEY = "a".repeat(64);
const TEST_SECRET = "test-unsubscribe-secret-123456";

describe("security utilities", () => {
  it("encrypts and decrypts secrets with AES-256-GCM", () => {
    const plaintext = "oauth-refresh-token-value-123";
    const encrypted = encryptSecret(plaintext, TEST_KEY);
    expect(encrypted).not.toContain(plaintext);
    expect(decryptSecret(encrypted, TEST_KEY)).toBe(plaintext);
  });

  it("fails decryption if ciphertext is tampered with", () => {
    const encrypted = encryptSecret("sensitive-token", TEST_KEY);
    const parts = encrypted.split(".");
    const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -2)}AA`;
    expect(() => decryptSecret(tampered, TEST_KEY)).toThrow();
  });

  it("signs and verifies unsubscribe tokens and rejects tampering", () => {
    const token = createUnsubscribeToken(
      { userId: "user-1", email: "Lead@Example.com", campaignId: "camp-9" },
      TEST_SECRET
    );
    const verified = verifyUnsubscribeToken(token, TEST_SECRET);
    expect(verified).toEqual({
      userId: "user-1",
      email: "lead@example.com",
      campaignId: "camp-9",
    });

    expect(verifyUnsubscribeToken(`${token}x`, TEST_SECRET)).toBeNull();
    expect(verifyUnsubscribeToken(token, "wrong-secret-0123456789")).toBeNull();
  });

  it("enforces rate limits per window", () => {
    resetRateLimitsForTests();
    expect(checkRateLimit("k1", 2, 1000, 0).allowed).toBe(true);
    expect(checkRateLimit("k1", 2, 1000, 100).allowed).toBe(true);
    expect(checkRateLimit("k1", 2, 1000, 200).allowed).toBe(false);
    // Window reset
    expect(checkRateLimit("k1", 2, 1000, 1001).allowed).toBe(true);
  });
});
