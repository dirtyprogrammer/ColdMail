import { describe, expect, it } from "vitest";
import { MockEmailProvider } from "@/lib/ai/providers/mock";
import {
  buildSendIdempotencyKey,
  canSendWithAccountLimit,
  computeBackoffDelayMs,
  getSendingConfig,
  isEmailSuppressed,
} from "@/lib/sending/safety";

describe("AI writer & sending safety", () => {
  it("MockEmailProvider returns 3 variations using provided facts only", async () => {
    const provider = new MockEmailProvider();
    const res = await provider.generate({
      recipient: "Jordan",
      company: "Northwind",
      product: "ColdMail",
      purpose: "Explore outreach workflow improvements",
      emailPurpose: "Cold outreach",
      tone: "Friendly",
      length: "Medium",
    });
    expect(res.provider).toBe("mock");
    expect(res.emails).toHaveLength(3);
    expect(res.emails[0].email).toContain("Jordan");
    expect(res.emails[0].email).toContain("Northwind");
    expect(res.emails[0].email).toContain("ColdMail");
  });

  it("keeps bulk sending disabled by default", () => {
    delete process.env.EMAIL_SENDING_ENABLED;
    expect(getSendingConfig().sendingEnabled).toBe(false);
  });

  it("produces deterministic idempotency keys and enforces suppression", () => {
    const k1 = buildSendIdempotencyKey("camp1", "lead1", 0);
    const k2 = buildSendIdempotencyKey("camp1", "lead1", 0);
    const k3 = buildSendIdempotencyKey("camp1", "lead1", 1);
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);

    expect(isEmailSuppressed("USER@Example.com", ["user@example.com"])).toBe(true);
    expect(isEmailSuppressed("other@example.com", ["user@example.com"])).toBe(false);
    expect(canSendWithAccountLimit(24, 25)).toBe(true);
    expect(canSendWithAccountLimit(25, 25)).toBe(false);
    expect(computeBackoffDelayMs(2)).toBe(120_000);
  });
});
