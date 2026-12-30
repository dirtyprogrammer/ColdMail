"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  Megaphone,
  Mail,
  CalendarClock,
  TrendingUp,
  PieChart,
  Activity as ActivityIcon,
  Info,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { STORAGE_KEYS, useIsClient, useLocalStorageValue } from "@/lib/storage";
import type { Campaign, EmailDraft, EmailSequence, Lead } from "@/lib/types";

type Period = "7" | "30" | "all";

const EMPTY_LEADS: Lead[] = [];
const EMPTY_CAMPAIGNS: Campaign[] = [];
const EMPTY_SEQUENCES: EmailSequence[] = [];
const EMPTY_DRAFTS: EmailDraft[] = [];

function isWithinPeriod(date: string | undefined, period: Period, nowMs: number): boolean {
  if (period === "all") return true;
  if (!date) return false;
  const timestamp = new Date(date).getTime();
  if (Number.isNaN(timestamp)) return false;
  const days = Number(period);
  const cutoff = new Date(nowMs);
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return timestamp >= cutoff.getTime();
}

export default function AnalyticsPage() {
  const isClient = useIsClient();
  const [period, setPeriod] = useState<Period>("30");
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const [leads] = useLocalStorageValue<Lead[]>(STORAGE_KEYS.leads, EMPTY_LEADS);
  const [campaigns] = useLocalStorageValue<Campaign[]>(
    STORAGE_KEYS.campaigns,
    EMPTY_CAMPAIGNS
  );
  const [sequences] = useLocalStorageValue<EmailSequence[]>(
    STORAGE_KEYS.sequences,
    EMPTY_SEQUENCES
  );
  const [drafts] = useLocalStorageValue<EmailDraft[]>(
    STORAGE_KEYS.drafts,
    EMPTY_DRAFTS
  );

  const safeLeads = Array.isArray(leads) ? leads : EMPTY_LEADS;
  const safeCampaigns = Array.isArray(campaigns) ? campaigns : EMPTY_CAMPAIGNS;
  const safeSequences = Array.isArray(sequences) ? sequences : EMPTY_SEQUENCES;
  const safeDrafts = Array.isArray(drafts) ? drafts : EMPTY_DRAFTS;

  const filteredLeads = useMemo(
    () =>
      nowMs > 0
        ? safeLeads.filter((lead) => isWithinPeriod(lead.createdAt, period, nowMs))
        : [],
    [safeLeads, period, nowMs]
  );

  const filteredCampaigns = useMemo(
    () =>
      nowMs > 0
        ? safeCampaigns.filter((c) => isWithinPeriod(c.createdAt, period, nowMs))
        : [],
    [safeCampaigns, period, nowMs]
  );

  const leadBars = useMemo(() => {
    if (!isClient || nowMs === 0) return [];
    const days = period === "7" ? 7 : 30;
    return Array.from({ length: days }, (_, index) => {
      const date = new Date(nowMs);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (days - 1 - index));

      const count = safeLeads.filter((lead) => {
        if (!lead.createdAt) return false;
        const leadDate = new Date(lead.createdAt);
        return (
          !Number.isNaN(leadDate.getTime()) &&
          leadDate.toDateString() === date.toDateString()
        );
      }).length;

      return {
        label:
          days === 7
            ? date.toLocaleDateString("en-US", { weekday: "short" })
            : String(date.getDate()),
        count,
      };
    });
  }, [isClient, safeLeads, period, nowMs]);

  const maxLeads = Math.max(...leadBars.map((bar) => bar.count), 1);

  const campaignCounts = {
    active: safeCampaigns.filter((c) => c.status.toLowerCase() === "active").length,
    draft: safeCampaigns.filter((c) => c.status.toLowerCase() === "draft").length,
    completed: safeCampaigns.filter((c) => c.status.toLowerCase() === "completed").length,
  };

  const sequenceCounts = {
    active: safeSequences.filter((s) => s.status.toLowerCase() === "active").length,
    draft: safeSequences.filter((s) => s.status.toLowerCase() === "draft").length,
    paused: safeSequences.filter((s) => s.status.toLowerCase() === "paused").length,
  };

  return (
    <AppShell
      title="Analytics"
      breadcrumb="Workspace / Analytics"
      description="Real metrics from your current ColdMail workspace."
      actions={
        <div className="flex gap-1 rounded-xl border border-[#DCE5DE] bg-white p-1">
          {(["7", "30", "all"] as Period[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPeriod(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                period === item
                  ? "bg-[#173D30] text-white"
                  : "text-[#66786E] hover:bg-[#F2F6F3]"
              }`}
            >
              {item === "all" ? "All Time" : `${item} Days`}
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#D4E8DA] bg-[#EAF5ED] p-4 text-xs text-[#2E4F3D]">
        <Info size={17} className="mt-0.5 shrink-0 text-[#245B3D]" />
        <p>
          <strong>Tracked vs. unavailable metrics:</strong> Lead, campaign, draft,
          and sequence counts reflect real data in your workspace. Email delivery,
          bounce, reply, and unsubscribe metrics will appear once an email sending
          provider is connected (Phases 7–8).
        </p>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/leads" className="block">
          <StatCard
            title="Total Leads"
            value={safeLeads.length}
            note={`${filteredLeads.length} in selected period`}
            icon={Users}
          />
        </Link>
        <Link href="/campaigns" className="block">
          <StatCard
            title="Campaigns"
            value={safeCampaigns.length}
            note={`${filteredCampaigns.length} in selected period`}
            icon={Megaphone}
          />
        </Link>
        <Link href="/writer" className="block">
          <StatCard
            title="Saved Drafts"
            value={safeDrafts.length}
            note="AI-generated drafts"
            icon={Mail}
          />
        </Link>
        <Link href="/sequences" className="block">
          <StatCard
            title="Sequences"
            value={safeSequences.length}
            note={`${sequenceCounts.active} active`}
            icon={CalendarClock}
          />
        </Link>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Lead Growth */}
        <Card className="p-6 xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#14241E]">Lead Growth</h2>
              <p className="mt-0.5 text-xs text-[#7D8E84]">
                New leads added ({period === "7" ? "last 7 days" : "last 30 days"})
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
              <TrendingUp size={18} />
            </div>
          </div>

          <div className="flex h-52 items-end gap-1.5 sm:gap-2">
            {leadBars.map((bar, index) => (
              <div
                key={`${bar.label}-${index}`}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className="text-[10px] font-medium text-[#66786E]">
                  {bar.count > 0 ? bar.count : ""}
                </span>
                <div
                  className="w-full max-w-9 rounded-t-md bg-[#2E7855] transition-all hover:bg-[#173D30]"
                  style={{
                    height: `${Math.max(
                      (bar.count / maxLeads) * 140,
                      bar.count > 0 ? 6 : 3
                    )}px`,
                    opacity: bar.count > 0 ? 1 : 0.18,
                  }}
                />
                <span className="text-[10px] text-[#8B9C92]">{bar.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#EEF3EF] pt-4 text-xs">
            <span className="text-[#66786E]">Leads added in selected period</span>
            <span className="font-bold text-[#173D30]">
              {filteredLeads.length}
            </span>
          </div>
        </Card>

        {/* Campaign Status */}
        <Card className="p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
              <PieChart size={18} />
            </div>
            <div>
              <h2 className="font-bold text-[#14241E]">Campaign Status</h2>
              <p className="text-xs text-[#7D8E84]">Current breakdown</p>
            </div>
          </div>

          <div className="space-y-5">
            {[
              { label: "Active", count: campaignCounts.active, color: "bg-[#2E7855]" },
              { label: "Draft", count: campaignCounts.draft, color: "bg-amber-400" },
              { label: "Completed", count: campaignCounts.completed, color: "bg-sky-500" },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-[#53645A]">{item.label}</span>
                  <span className="font-semibold text-[#14241E]">
                    {item.count}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EDF2EE]">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{
                      width: `${
                        safeCampaigns.length
                          ? (item.count / safeCampaigns.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs text-[#8B9C92]">
            {safeCampaigns.length} total campaign{safeCampaigns.length === 1 ? "" : "s"}
          </p>
        </Card>
      </div>

      {/* Email Delivery Metrics Placeholder (Honest Empty State) */}
      <Card className="p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <ActivityIcon size={18} className="text-[#32724C]" />
          <h2 className="font-bold text-[#14241E]">
            Delivery Performance (Not Connected)
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {["Emails Sent", "Delivered", "Bounced", "Unsubscribes"].map(
            (metric) => (
              <div
                key={metric}
                className="rounded-xl border border-dashed border-[#D3E0D7] bg-[#FAFCFA] p-4"
              >
                <p className="text-xs text-[#7D8E84]">{metric}</p>
                <p className="mt-2 text-2xl font-bold text-[#A1B0A7]">—</p>
                <p className="mt-1 text-[11px] text-[#8B9C92]">
                  Awaiting sending provider
                </p>
              </div>
            )
          )}
        </div>
      </Card>
    </AppShell>
  );
}
