"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  Megaphone,
  Mail,
  CalendarClock,
  TrendingUp,
  BarChart3,
  PieChart,
  Activity,
} from "lucide-react";

type Lead = {
  id: number;
  createdAt?: string;
  date?: string;
};

type Campaign = {
  id: number;
  status: string;
  createdAt?: string;
  date?: string;
};

type Sequence = {
  id: number;
  status: string;
};

type Draft = {
  id?: number;
  createdAt?: string;
};

type Period = "7" | "30" | "all";

export default function AnalyticsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [period, setPeriod] = useState<Period>("30");
  const [loaded, setLoaded] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
    try {
      setLeads(JSON.parse(localStorage.getItem("coldmail-leads") || "[]"));
      setCampaigns(
        JSON.parse(localStorage.getItem("coldmail-campaigns") || "[]")
      );
      setSequences(
        JSON.parse(localStorage.getItem("coldmail-sequences") || "[]")
      );
      setDrafts(
        JSON.parse(localStorage.getItem("coldmail-saved-emails") || "[]")
      );
    } catch (error) {
      console.error("Could not load analytics:", error);
    }

    setLoaded(true);
  }, []);

  const isWithinPeriod = (date?: string) => {
    if (period === "all") return true;
    if (!date) return false;

    const timestamp = new Date(date).getTime();

    if (Number.isNaN(timestamp)) return false;

    const days = Number(period);
    const cutoff = new Date();

    cutoff.setDate(cutoff.getDate() - days);
    cutoff.setHours(0, 0, 0, 0);

    return timestamp >= cutoff.getTime();
  };

  const filteredLeads = useMemo(
    () => leads.filter((lead) => isWithinPeriod(lead.createdAt || lead.date)),
    [leads, period]
  );

  const campaignCounts = {
    draft: campaigns.filter((item) =>
      item.status?.toLowerCase().includes("draft")
    ).length,
    active: campaigns.filter((item) =>
      item.status?.toLowerCase().includes("active")
    ).length,
    completed: campaigns.filter((item) =>
      item.status?.toLowerCase().includes("completed")
    ).length,
  };

  const sequenceCounts = {
    draft: sequences.filter((item) =>
      item.status?.toLowerCase().includes("draft")
    ).length,
    active: sequences.filter((item) =>
      item.status?.toLowerCase().includes("active")
    ).length,
    completed: sequences.filter((item) =>
      item.status?.toLowerCase().includes("completed")
    ).length,
  };

  const totalCampaigns = campaigns.length;
  const totalSequences = sequences.length;

  const leadBars = useMemo(() => {
  if (!currentDate) return [];

  const days = period === "7" ? 7 : period === "30" ? 30 : 7;

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(currentDate.getTime());

    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1 - index));

    const count = leads.filter((lead) => {
      const value = lead.createdAt || lead.date;
      if (!value) return false;

      const leadDate = new Date(value);

      return (
        !Number.isNaN(leadDate.getTime()) &&
        leadDate.toDateString() === date.toDateString()
      );
    }).length;

    return {
      label:
        days === 7
          ? date.toLocaleDateString("en", { weekday: "short" })
          : date.getDate().toString(),
      count,
    };
  });
}, [leads, period, currentDate]);

  const maxLeads = Math.max(...leadBars.map((bar) => bar.count), 1);

  const cardData = [
    {
      title: "Total Leads",
      value: leads.length,
      filtered: filteredLeads.length,
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      href: "/leads",
    },
    {
      title: "Campaigns",
      value: totalCampaigns,
      filtered: totalCampaigns,
      icon: Megaphone,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      href: "/campaigns",
    },
    {
      title: "Saved Drafts",
      value: drafts.length,
      filtered: drafts.length,
      icon: Mail,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      href: "/writer",
    },
    {
      title: "Sequences",
      value: totalSequences,
      filtered: totalSequences,
      icon: CalendarClock,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      href: "/sequences",
    },
  ];

  if (!loaded || !currentDate) {
    return (
      <div className="min-h-screen bg-[#07130f] text-white flex items-center justify-center">
        Loading analytics...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#07130f] text-white px-5 py-8 md:px-10">
      <div className="max-w-7xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-8"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-9">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-sm mb-2">
              <BarChart3 size={17} />
              Performance Overview
            </div>

            <h1 className="text-3xl font-bold">Analytics</h1>

            <p className="text-gray-400 mt-2">
              Understand your ColdMail workspace at a glance.
            </p>
          </div>

          <div className="flex gap-2 bg-[#10221a] border border-[#203a2c] rounded-xl p-1">
            {(["7", "30", "all"] as Period[]).map((item) => (
              <button
                key={item}
                onClick={() => setPeriod(item)}
                className={`px-4 py-2 rounded-lg text-sm transition ${
                  period === item
                    ? "bg-emerald-500 text-[#07130f] font-semibold"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {item === "all" ? "All Time" : `${item} Days`}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Cards */}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
          {cardData.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                href={card.href}
                key={card.title}
                className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-5 hover:border-emerald-500/50 transition"
              >
                <div className="flex justify-between items-center mb-5">
                  <div className={`p-3 rounded-xl ${card.bg}`}>
                    <Icon size={21} className={card.color} />
                  </div>

                  <TrendingUp size={17} className="text-emerald-400" />
                </div>

                <p className="text-gray-400 text-sm">{card.title}</p>

                <h2 className="text-3xl font-bold mt-2">{card.value}</h2>

                <p className="text-xs text-gray-500 mt-2">
                  {card.title === "Total Leads"
                    ? `${card.filtered} added in selected period`
                    : "In your workspace"}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
          {/* Lead Growth */}

          <div className="xl:col-span-2 bg-[#10221a] border border-[#203a2c] rounded-2xl p-6">
            <div className="flex justify-between items-center mb-7">
              <div>
                <h2 className="text-lg font-semibold">Lead Growth</h2>
                <p className="text-sm text-gray-400 mt-1">
                  New leads added over time
                </p>
              </div>

              <div className="p-2 rounded-lg bg-emerald-500/10">
                <TrendingUp size={19} className="text-emerald-400" />
              </div>
            </div>

            <div className="h-52 flex items-end gap-2">
              {leadBars.map((bar, index) => (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center justify-end gap-2 h-full min-w-0"
                >
                  <span className="text-xs text-gray-400">{bar.count || ""}</span>

                  <div
                    className="w-full max-w-10 rounded-t-md bg-emerald-400 hover:bg-emerald-300 transition-all"
                    style={{
                      height: `${Math.max(
                        (bar.count / maxLeads) * 140,
                        bar.count > 0 ? 5 : 2
                      )}px`,
                      opacity: bar.count > 0 ? 1 : 0.2,
                    }}
                  />

                  <span className="text-[10px] text-gray-500">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#203a2c] mt-5 pt-4 flex justify-between text-sm">
              <span className="text-gray-400">Leads in selected period</span>
              <span className="font-semibold text-emerald-400">
                {filteredLeads.length}
              </span>
            </div>
          </div>

          {/* Campaign Status */}

          <div className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-7">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <PieChart size={19} className="text-purple-400" />
              </div>

              <div>
                <h2 className="font-semibold">Campaign Status</h2>
                <p className="text-xs text-gray-400">Current overview</p>
              </div>
            </div>

            <div className="space-y-5">
              {[
                {
                  label: "Active",
                  count: campaignCounts.active,
                  color: "bg-emerald-400",
                },
                {
                  label: "Draft",
                  count: campaignCounts.draft,
                  color: "bg-amber-400",
                },
                {
                  label: "Completed",
                  count: campaignCounts.completed,
                  color: "bg-blue-400",
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-300">{item.label}</span>
                    <span className="text-white font-medium">{item.count}</span>
                  </div>

                  <div className="h-2 bg-[#203a2c] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full`}
                      style={{
                        width: `${
                          totalCampaigns
                            ? (item.count / totalCampaigns) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-500 mt-7">
              {totalCampaigns} total campaigns
            </p>
          </div>
        </div>

        {/* Sequence Analytics */}

        <div className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-emerald-500/10">
              <CalendarClock size={20} className="text-emerald-400" />
            </div>

            <div>
              <h2 className="font-semibold">Sequence Overview</h2>
              <p className="text-sm text-gray-400">
                Current sequence status
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                label: "Active Sequences",
                count: sequenceCounts.active,
                color: "text-emerald-400",
              },
              {
                label: "Draft Sequences",
                count: sequenceCounts.draft,
                color: "text-amber-400",
              },
              {
                label: "Completed Sequences",
                count: sequenceCounts.completed,
                color: "text-blue-400",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-[#0b1a13] border border-[#203a2c] rounded-xl p-5"
              >
                <p className="text-sm text-gray-400">{item.label}</p>
                <h3 className={`text-3xl font-bold mt-3 ${item.color}`}>
                  {item.count}
                </h3>
              </div>
            ))}
          </div>
        </div>

        {/* Workspace Summary */}

        <div className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <Activity size={20} className="text-emerald-400" />
            <h2 className="font-semibold">Workspace Summary</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            <div>
              <p className="text-xs text-gray-500">Total Leads</p>
              <p className="text-xl font-bold mt-1">{leads.length}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Campaigns</p>
              <p className="text-xl font-bold mt-1">{campaigns.length}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Saved Drafts</p>
              <p className="text-xl font-bold mt-1">{drafts.length}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Sequences</p>
              <p className="text-xl font-bold mt-1">{sequences.length}</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}