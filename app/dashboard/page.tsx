"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Users,
  Sparkles,
  Send,
  FileText,
  MessageCircle,
  Plus,
  ArrowUpRight,
  ArrowRight,
  Mail,
  CalendarClock,
  Settings,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { clearActivities } from "@/app/lib/activity";
import { formatDate } from "@/lib/utils";
import type { Activity, Campaign, EmailDraft, Lead } from "@/lib/types";

const EMPTY_LEADS: Lead[] = [];
const EMPTY_CAMPAIGNS: Campaign[] = [];
const EMPTY_DRAFTS: EmailDraft[] = [];
const EMPTY_ACTIVITIES: Activity[] = [];

export default function DashboardPage() {
  const toast = useToast();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [leads] = useLocalStorageValue<Lead[]>(STORAGE_KEYS.leads, EMPTY_LEADS);
  const [campaigns] = useLocalStorageValue<Campaign[]>(
    STORAGE_KEYS.campaigns,
    EMPTY_CAMPAIGNS
  );
  const [drafts] = useLocalStorageValue<EmailDraft[]>(
    STORAGE_KEYS.drafts,
    EMPTY_DRAFTS
  );
  const [activities] = useLocalStorageValue<Activity[]>(
    STORAGE_KEYS.activity,
    EMPTY_ACTIVITIES
  );

  const safeLeads = Array.isArray(leads) ? leads : EMPTY_LEADS;
  const safeCampaigns = Array.isArray(campaigns) ? campaigns : EMPTY_CAMPAIGNS;
  const safeDrafts = Array.isArray(drafts) ? drafts : EMPTY_DRAFTS;
  const safeActivities = Array.isArray(activities)
    ? activities
    : EMPTY_ACTIVITIES;

  const repliedLeadsCount = safeLeads.filter(
    (lead) => lead.status === "replied"
  ).length;

  const handleClearActivities = () => {
    clearActivities();
    setConfirmClearOpen(false);
    toast.success("Activity history cleared");
  };

  return (
    <AppShell
      title="Dashboard"
      breadcrumb="Workspace / Overview"
      actions={
        <Link href="/campaigns">
          <Button size="md">
            <Plus size={16} />
            Create campaign
          </Button>
        </Link>
      }
    >
      {/* Welcome */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#14241E]">
            Good to see you!
          </h2>
          <p className="mt-1.5 text-sm text-[#66786E]">
            Here&apos;s an overview of your ColdMail workspace.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/leads" className="block">
          <StatCard
            title="Total leads"
            value={safeLeads.length}
            note="Contacts in workspace"
            icon={Users}
          />
        </Link>
        <Link href="/campaigns" className="block">
          <StatCard
            title="Campaigns"
            value={safeCampaigns.length}
            note={`${safeCampaigns.filter((c) => c.status === "Active").length} active`}
            icon={Send}
          />
        </Link>
        <Link href="/writer" className="block">
          <StatCard
            title="Email drafts"
            value={safeDrafts.length}
            note="Saved AI drafts"
            icon={FileText}
          />
        </Link>
        <Link href="/analytics" className="block">
          <StatCard
            title="Replied leads"
            value={repliedLeadsCount}
            note="Email sync not connected yet"
            icon={MessageCircle}
          />
        </Link>
      </div>

      {/* Quick actions */}
      <section className="mb-8">
        <h3 className="mb-4 text-base font-bold text-[#14241E]">
          Quick actions
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              href: "/leads",
              icon: Users,
              title: "Add new leads",
              description: "Organize your contacts and prospects.",
            },
            {
              href: "/writer",
              icon: Sparkles,
              title: "Write with AI",
              description: "Create personalized email drafts.",
            },
            {
              href: "/campaigns",
              icon: Send,
              title: "Manage campaigns",
              description: "Review and organize your outreach campaigns.",
            },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group rounded-2xl border border-[#E5ECE6] bg-white p-5 transition hover:border-[#8FC7A3] hover:shadow-sm"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
                    <Icon size={20} />
                  </div>
                  <ArrowUpRight
                    size={17}
                    className="text-gray-400 transition group-hover:text-[#32724C]"
                  />
                </div>
                <h4 className="text-sm font-semibold text-[#14241E]">
                  {action.title}
                </h4>
                <p className="mt-1.5 text-xs text-[#66786E]">
                  {action.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-[#14241E]">
              Recent activity
            </h3>
            <p className="mt-1 text-xs text-[#7D8E84]">
              Your latest workspace activity
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#7D8E84]">
              {safeActivities.length} total
            </span>
            <Link
              href="/activity"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#32724C] hover:text-[#173D30]"
            >
              View all <ArrowRight size={14} />
            </Link>
            {safeActivities.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="text-xs font-semibold text-red-500 transition hover:text-red-700"
              >
                Clear activity
              </button>
            )}
          </div>
        </div>

        {safeActivities.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="Nothing here yet"
            description="Your activity will appear here when you start adding leads, drafts, sequences, and campaigns."
            action={
              <Link href="/leads">
                <Button variant="secondary" size="sm">
                  Get started <ArrowRight size={14} />
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[#EEF3EF]">
            {safeActivities.slice(0, 6).map((activity) => {
              const Icon =
                activity.type === "lead"
                  ? Users
                  : activity.type === "campaign"
                  ? Send
                  : activity.type === "sequence"
                  ? CalendarClock
                  : activity.type === "settings" || activity.type === "account"
                  ? Settings
                  : FileText;

              return (
                <div
                  key={String(activity.id)}
                  className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-semibold text-[#14241E]">
                      {activity.title}
                    </h4>
                    <p className="mt-0.5 truncate text-xs text-[#66786E]">
                      {activity.description}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[11px] text-[#8B9C92]">
                    {formatDate(activity.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <footer className="mt-10 text-center text-xs text-[#8B9C92]">
        ColdMail © 2026 · Thoughtful outreach starts here.
      </footer>

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearActivities}
        title="Clear all activity?"
        description="This will remove all activity items and notifications from your local workspace history."
        confirmLabel="Clear activity"
      />
    </AppShell>
  );
}
