export type EntityId = string | number;

export type LeadStatus =
  | "new"
  | "contacted"
  | "replied"
  | "qualified"
  | "unsubscribed"
  | "bounced";

export interface Lead {
  id: EntityId;
  name: string;
  email: string;
  company: string;
  jobTitle?: string;
  phone?: string;
  website?: string;
  status?: LeadStatus;
  tags?: string[];
  notes?: string;
  activityId?: EntityId;
  createdAt?: string;
  updatedAt?: string;
}

export type CampaignStatus =
  | "Draft"
  | "Scheduled"
  | "Active"
  | "Paused"
  | "Completed"
  | "Cancelled";

export interface Campaign {
  id: EntityId;
  name: string;
  description: string;
  status: CampaignStatus;
  sequenceId?: EntityId;
  leadIds?: EntityId[];
  createdAt: string;
  updatedAt?: string;
}

export type SequenceStatus = "Draft" | "Active" | "Paused" | "Completed";

export interface SequenceStep {
  id: EntityId;
  subject: string;
  content: string;
  delay: number;
}

export interface EmailSequence {
  id: EntityId;
  name: string;
  description: string;
  status: SequenceStatus;
  steps: number;
  emailSteps?: SequenceStep[];
  createdAt: string;
  updatedAt?: string;
}

export interface EmailTemplate {
  id: EntityId;
  name: string;
  category: string;
  subject: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface EmailDraft {
  id?: EntityId;
  title: string;
  email: string;
  subject?: string;
  recipient?: string;
  company?: string;
  tone?: string;
  length?: string;
  emailPurpose?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ActivityType =
  | "lead"
  | "campaign"
  | "draft"
  | "sequence"
  | "template"
  | "account"
  | "settings";

export interface Activity {
  id: EntityId;
  title: string;
  description: string;
  type: ActivityType;
  createdAt: string;
}

export interface UserSettings {
  fullName: string;
  email: string;
  company: string;
  website: string;
  jobTitle: string;
  emailNotifications: boolean;
  campaignNotifications: boolean;
  weeklyReports: boolean;
}

export interface EmailAccount {
  id: EntityId;
  email: string;
  provider: "Gmail" | "Outlook" | "Other";
  isDefault: boolean;
  status?: "demo" | "connected" | "expired" | "revoked";
  createdAt?: string;
}

export interface SupportRequest {
  id: EntityId;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: "Pending" | "Resolved";
}
