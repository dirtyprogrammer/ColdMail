import { z } from "zod";

export const generateEmailSchema = z.object({
  recipient: z.string().trim().min(1, "Recipient name is required").max(120),
  company: z.string().trim().min(1, "Company name is required").max(120),
  product: z.string().trim().min(1, "Product or service is required").max(200),
  purpose: z.string().trim().min(1, "Outreach context is required").max(1500),
  emailPurpose: z
    .enum([
      "Cold outreach",
      "Follow-up email",
      "Partnership proposal",
      "Product introduction",
      "Meeting request",
      "Networking",
    ])
    .default("Cold outreach"),
  tone: z
    .enum(["Professional", "Friendly", "Persuasive", "Casual"])
    .default("Professional"),
  length: z.enum(["Short", "Medium", "Long"]).default("Medium"),
  personalization: z.string().trim().max(1000).optional(),
});

export const leadStatusSchema = z.enum([
  "new",
  "contacted",
  "replied",
  "qualified",
  "unsubscribed",
  "bounced",
]);

export const createLeadSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().toLowerCase().email().max(320),
  company: z.string().trim().min(1).max(200),
  jobTitle: z.string().trim().max(150).optional().default(""),
  phone: z.string().trim().max(60).optional().default(""),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine(
      (v) => !v || /^https?:\/\//i.test(v),
      "Website must start with http:// or https://"
    ),
  status: leadStatusSchema.optional().default("new"),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  notes: z.string().trim().max(4000).optional().default(""),
});

export const updateLeadSchema = createLeadSchema.partial();

export const campaignStatusSchema = z.enum([
  "Draft",
  "Scheduled",
  "Active",
  "Paused",
  "Completed",
  "Cancelled",
]);

export const createCampaignSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  status: campaignStatusSchema.optional().default("Draft"),
  sequenceId: z.string().uuid().nullable().optional(),
  emailAccountId: z.string().uuid().nullable().optional(),
  scheduleConfig: z
    .object({
      timezone: z.string().trim().max(64).default("UTC"),
      windowStart: z.string().regex(/^\d{2}:\d{2}$/).default("09:00"),
      windowEnd: z.string().regex(/^\d{2}:\d{2}$/).default("17:00"),
      days: z.array(z.number().int().min(0).max(6)).min(1).max(7).default([1, 2, 3, 4, 5]),
      dailyLimit: z.number().int().min(1).max(200).default(20),
    })
    .optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export const sequenceStatusSchema = z.enum([
  "Draft",
  "Active",
  "Paused",
  "Completed",
]);

export const sequenceStepSchema = z.object({
  id: z.string().optional(),
  subject: z.string().trim().max(300).default(""),
  content: z.string().trim().max(20000).default(""),
  delay: z.number().int().min(0).max(365).default(0),
});

export const createSequenceSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  status: sequenceStatusSchema.optional().default("Draft"),
  emailSteps: z.array(sequenceStepSchema).max(20).optional(),
});

export const updateSequenceSchema = createSequenceSchema.partial();

export const createTemplateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80).default("Cold Outreach"),
  subject: z.string().trim().min(1).max(300),
  content: z.string().trim().min(1).max(20000),
});

export const updateTemplateSchema = createTemplateSchema.partial();

export const createDraftSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subject: z.string().trim().max(300).optional().default(""),
  email: z.string().trim().min(1).max(25000),
  recipient: z.string().trim().max(120).optional(),
  company: z.string().trim().max(120).optional(),
  emailPurpose: z.string().trim().max(80).optional(),
  tone: z.string().trim().max(40).optional(),
  length: z.string().trim().max(40).optional(),
  provider: z.string().trim().max(40).optional(),
});

export const updateDraftSchema = createDraftSchema.partial();

export const updateProfileSchema = z.object({
  fullName: z.string().trim().max(160).optional(),
  company: z.string().trim().max(160).optional(),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine(
      (v) => !v || /^https?:\/\//i.test(v),
      "Website must start with http:// or https://"
    ),
  jobTitle: z.string().trim().max(120).optional(),
  emailNotifications: z.boolean().optional(),
  campaignNotifications: z.boolean().optional(),
  weeklyReports: z.boolean().optional(),
  privacyAnalyticsOptIn: z.boolean().optional(),
});

export const supportRequestSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(320),
  message: z.string().trim().min(5, "Please provide at least 5 characters").max(5000),
});

export const migrationPayloadSchema = z.object({
  leads: z.array(z.any()).max(2000).optional().default([]),
  campaigns: z.array(z.any()).max(500).optional().default([]),
  sequences: z.array(z.any()).max(200).optional().default([]),
  templates: z.array(z.any()).max(500).optional().default([]),
  drafts: z.array(z.any()).max(1000).optional().default([]),
});
