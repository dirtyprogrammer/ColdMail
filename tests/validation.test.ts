import { describe, expect, it } from "vitest";
import {
  createLeadSchema,
  createCampaignSchema,
  generateEmailSchema,
  supportRequestSchema,
} from "@/lib/validation";

describe("validation schemas", () => {
  it("accepts valid email writer input", () => {
    const result = generateEmailSchema.safeParse({
      recipient: "Alex Morgan",
      company: "Acme Corp",
      product: "ColdMail",
      purpose: "Share an outreach workflow idea",
      emailPurpose: "Cold outreach",
      tone: "Friendly",
      length: "Short",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty recipient or oversized context", () => {
    expect(
      generateEmailSchema.safeParse({
        recipient: "   ",
        company: "Acme",
        product: "Tool",
        purpose: "Hi",
      }).success
    ).toBe(false);

    expect(
      generateEmailSchema.safeParse({
        recipient: "Alex",
        company: "Acme",
        product: "Tool",
        purpose: "x".repeat(2000),
      }).success
    ).toBe(false);
  });

  it("validates and normalizes leads", () => {
    const parsed = createLeadSchema.parse({
      name: "  Jane Doe ",
      email: "  JANE@Example.COM ",
      company: "Example Co",
      website: "https://example.com",
    });
    expect(parsed.name).toBe("Jane Doe");
    expect(parsed.email).toBe("jane@example.com");
    expect(parsed.status).toBe("new");
  });

  it("rejects javascript: URLs on lead website", () => {
    const res = createLeadSchema.safeParse({
      name: "Jane",
      email: "jane@example.com",
      company: "Example Co",
      website: "javascript:alert(1)",
    });
    expect(res.success).toBe(false);
  });

  it("validates campaigns and support requests", () => {
    expect(createCampaignSchema.safeParse({ name: "Q1 Outreach" }).success).toBe(true);
    expect(
      supportRequestSchema.safeParse({
        name: "Sam",
        email: "sam@example.com",
        message: "Help!",
      }).success
    ).toBe(true);
  });
});
