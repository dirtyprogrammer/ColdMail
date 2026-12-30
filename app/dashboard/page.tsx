"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Mail,
  LayoutDashboard,
  Users,
  Sparkles,
  Send,
  CalendarClock,
  ChartNoAxesCombined,
  Settings,
  HelpCircle,
  Menu,
  X,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  ArrowRight,
  MessageCircle,
  FileText,
  ChevronDown,
} from "lucide-react";

import {
  getActivities,
  clearActivities,
  type Activity,
} from "../lib/activity";

export default function Dashboard() {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState("Dashboard");

  const [totalLeads, setTotalLeads] = useState(0);
  const [totalCampaigns, setTotalCampaigns] = useState(0);
  const [totalDrafts, setTotalDrafts] = useState(0);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<number[]>([]);
  const [notificationsInitialized, setNotificationsInitialized] =
    useState(false);

  const unreadCount = notificationsInitialized
    ? activities.filter(
        (activity) => !readNotificationIds.includes(activity.id)
      ).length
    : 0;

  // Mark all notifications as read
  const markAllAsRead = () => {
    const ids = activities.map((activity) => activity.id);

    setReadNotificationIds(ids);

    localStorage.setItem(
      "coldmail-read-notifications",
      JSON.stringify(ids)
    );
  };

  // Mark an individual notification as read
  const markNotificationAsRead = (id: number) => {
    const updatedIds = [...new Set([...readNotificationIds, id])];

    setReadNotificationIds(updatedIds);

    localStorage.setItem(
      "coldmail-read-notifications",
      JSON.stringify(updatedIds)
    );
  };

  // Load and update recent activities and notifications
  useEffect(() => {
    function updateActivities() {
      const latestActivities = getActivities();

      setActivities(latestActivities);

      setReadNotificationIds((previousIds) => {
        const existingIds = new Set(
          latestActivities.map((activity) => activity.id)
        );

        const updatedIds = previousIds.filter((id) =>
          existingIds.has(id)
        );

        localStorage.setItem(
          "coldmail-read-notifications",
          JSON.stringify(updatedIds)
        );

        return updatedIds;
      });
    }

    function loadNotifications() {
      try {
        const savedReadIds = localStorage.getItem(
          "coldmail-read-notifications"
        );

        const savedActivities = getActivities();

        if (savedReadIds === null) {
          const existingIds = savedActivities.map(
            (activity) => activity.id
          );

          localStorage.setItem(
            "coldmail-read-notifications",
            JSON.stringify(existingIds)
          );

          setReadNotificationIds(existingIds);
        } else {
          const parsedIds = JSON.parse(savedReadIds);

          setReadNotificationIds(
            Array.isArray(parsedIds) ? parsedIds : []
          );
        }

        setNotificationsInitialized(true);
      } catch {
        setReadNotificationIds([]);
        setNotificationsInitialized(true);
      }
    }

    updateActivities();
    loadNotifications();

    window.addEventListener(
      "coldmail-activity-updated",
      updateActivities
    );

    window.addEventListener("focus", updateActivities);

    return () => {
      window.removeEventListener(
        "coldmail-activity-updated",
        updateActivities
      );

      window.removeEventListener("focus", updateActivities);
    };
  }, []);

  // Load dashboard statistics
  useEffect(() => {
    function updateCounts() {
      try {
        const savedLeads = JSON.parse(
          localStorage.getItem("coldmail-leads") || "[]"
        );

        const savedCampaigns = JSON.parse(
          localStorage.getItem("coldmail-campaigns") || "[]"
        );

        const savedDrafts = JSON.parse(
          localStorage.getItem("coldmail-saved-emails") || "[]"
        );

        setTotalLeads(
          Array.isArray(savedLeads) ? savedLeads.length : 0
        );

        setTotalCampaigns(
          Array.isArray(savedCampaigns) ? savedCampaigns.length : 0
        );

        setTotalDrafts(
          Array.isArray(savedDrafts) ? savedDrafts.length : 0
        );
      } catch {
        setTotalLeads(0);
        setTotalCampaigns(0);
        setTotalDrafts(0);
      }
    }

    updateCounts();

    window.addEventListener("focus", updateCounts);

    return () => window.removeEventListener("focus", updateCounts);
  }, []);

  // Format activity timestamps
  function getTimeAgo(date: string) {
    const seconds = Math.floor(
      (Date.now() - new Date(date).getTime()) / 1000
    );

    if (!Number.isFinite(seconds) || seconds < 0) return "Just now";
    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;

    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  }

  // Navigation
  function navigateTo(page: string) {
    const routes: Record<string, string> = {
      Dashboard: "/dashboard",
      Leads: "/leads",
      "AI Email Writer": "/writer",
      Campaigns: "/campaigns",
      Sequences: "/sequences",
      "Email Templates": "/templates",
      Analytics: "/analytics",
      Settings: "/settings",
      "Help & Support": "/support",
    };

    const route = routes[page];

    if (route) {
      window.location.href = route;
    } else {
      setActive(page);
    }
  }

  // Main sidebar navigation
  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Leads", icon: Users },
    { name: "AI Email Writer", icon: Sparkles },
    { name: "Campaigns", icon: Send },
    { name: "Sequences", icon: CalendarClock },
    { name: "Email Templates", icon: FileText },
    { name: "Analytics", icon: ChartNoAxesCombined },
  ];

  const stats = [
    {
      title: "Total leads",
      value: totalLeads.toString(),
      icon: Users,
      note: "Your contacts",
    },
    {
      title: "Campaigns",
      value: totalCampaigns.toString(),
      icon: Send,
      note: "Your campaigns",
    },
    {
      title: "Email drafts",
      value: totalDrafts.toString(),
      icon: FileText,
      note: "AI-generated drafts",
    },
    {
      title: "Replies",
      value: "0",
      icon: MessageCircle,
      note: "Conversations",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#193629] flex">
      {/* Sidebar */}
      <aside
        className={`${
          collapsed ? "w-[78px]" : "w-[250px]"
        } bg-[#142A21] text-white min-h-screen flex flex-col transition-all duration-300 shrink-0`}
      >
        <div className="h-[75px] flex items-center justify-between px-5 border-b border-white/10">
          <a
            href="/"
            className="flex items-center gap-3 overflow-hidden hover:opacity-80 transition"
            title="Go to homepage"
          >
            <div className="w-9 h-9 rounded-lg bg-[#B9F1D1] text-[#173D30] flex items-center justify-center shrink-0">
              <Mail size={21} />
            </div>

            {!collapsed && (
              <span className="text-xl font-bold tracking-tight">
                ColdMail<span className="text-[#B9F1D1]">.</span>
              </span>
            )}
          </a>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-gray-400 hover:text-white hidden md:block"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <Menu size={19} /> : <X size={18} />}
          </button>
        </div>

        {!collapsed && (
          <div className="px-5 pt-7 pb-3">
            <p className="text-[10px] uppercase tracking-[2px] text-gray-500 font-semibold">
              Workspace
            </p>
          </div>
        )}

        {/* Main Navigation */}
        <nav className="px-3 space-y-1 flex-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const selected = active === item.name;

            return (
              <button
                key={item.name}
                onClick={() => navigateTo(item.name)}
                title={collapsed ? item.name : ""}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-[13px] transition-colors ${
                  selected
                    ? "bg-[#294738] text-[#B9F1D1] font-semibold"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={19} className="shrink-0" />
                {!collapsed && <span>{item.name}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Navigation */}
        <div className="px-3 pb-5 border-t border-white/10 pt-4 space-y-1">
          <button
            onClick={() => navigateTo("Help & Support")}
            title={collapsed ? "Help & Support" : ""}
            className="w-full flex items-center gap-3 px-3 py-3 text-gray-400 hover:text-white text-[13px] hover:bg-white/5 rounded-lg transition"
          >
            <HelpCircle size={19} />
            {!collapsed && "Help & Support"}
          </button>

          <button
            onClick={() => navigateTo("Settings")}
            title={collapsed ? "Settings" : ""}
            className="w-full flex items-center gap-3 px-3 py-3 text-gray-400 hover:text-white text-[13px] hover:bg-white/5 rounded-lg transition"
          >
            <Settings size={19} />
            {!collapsed && "Settings"}
          </button>

          <div className="border-t border-white/10 pt-4 mt-3 flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-[#B9F1D1] text-[#173D30] flex items-center justify-center font-bold text-sm shrink-0">
              C
            </div>

            {!collapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold">My Workspace</p>
                <p className="text-[11px] text-gray-400">Free plan</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">
        {/* Topbar */}
        <header className="h-[75px] bg-white border-b border-gray-100 flex items-center justify-between px-5 md:px-9">
          <div>
            <p className="text-xs text-gray-400">Workspace / Overview</p>
            <h1 className="text-lg font-bold mt-1">{active}</h1>
          </div>

          <div className="flex items-center gap-4">
            <button className="text-gray-500 hover:text-[#245B3D]">
              <Search size={19} />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative text-gray-500 hover:text-[#245B3D]"
                aria-label="Notifications"
              >
                <Bell size={19} />

                {unreadCount > 0 && (
                  <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#75C795] px-1 text-[10px] font-bold text-[#173b2d]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-10 z-50 w-80 overflow-hidden rounded-2xl border border-[#e5ece6] bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-gray-100 p-4">
                    <h3 className="font-semibold text-[#173b2d]">
                      Notifications
                    </h3>

                    <button
                      onClick={markAllAsRead}
                      className="text-xs font-semibold text-[#6a9b7d] hover:text-[#245B3D]"
                    >
                      Mark all as read
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {activities.length === 0 ? (
                      <p className="p-6 text-center text-sm text-gray-400">
                        No notifications yet.
                      </p>
                    ) : (
                      activities.slice(0, 8).map((activity) => (
                        <button
                          type="button"
                          key={activity.id}
                          onClick={() =>
                            markNotificationAsRead(activity.id)
                          }
                          className={`block w-full border-b border-gray-50 p-4 text-left transition hover:bg-[#f7f9f7] ${
                            readNotificationIds.includes(activity.id)
                              ? "bg-white"
                              : "bg-[#f0f8f2]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-[#234532]">
                              {activity.title}
                            </p>

                            {!readNotificationIds.includes(activity.id) && (
                              <span className="h-2 w-2 rounded-full bg-[#75C795]" />
                            )}
                          </div>

                          <p className="mt-1 text-xs text-gray-500">
                            {activity.description}
                          </p>

                          <p className="mt-2 text-[11px] text-gray-400">
                            {getTimeAgo(activity.createdAt)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="border-t border-gray-100 p-3 text-center">
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        window.location.href = "/activity";
                      }}
                      className="text-sm font-semibold text-[#6a9b7d] hover:text-[#245B3D]"
                    >
                      View all activity →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-gray-200" />

            <button className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-[#DDF2E3] text-[#245B3D] flex items-center justify-center font-bold text-sm">
                C
              </div>
              <ChevronDown size={15} className="text-gray-400" />
            </button>
          </div>
        </header>

        {/* Dashboard body */}
        <div className="p-5 md:p-9 max-w-[1450px] mx-auto">
          {/* Welcome */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Good to see you!
              </h2>
              <p className="text-sm text-gray-500 mt-2">
                Here's an overview of your ColdMail workspace.
              </p>
            </div>

            <button
              onClick={() => navigateTo("Campaigns")}
              className="bg-[#173D30] hover:bg-[#245B3D] text-white px-5 py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              <Plus size={17} />
              Create campaign
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="bg-white border border-[#E8EEE9] rounded-xl p-5 hover:shadow-md transition"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">
                      {stat.title}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-[#EAF5ED] text-[#32724C] flex items-center justify-center">
                      <Icon size={18} />
                    </div>
                  </div>

                  <h3 className="text-3xl font-bold mt-4">{stat.value}</h3>
                  <p className="text-xs text-gray-400 mt-2">{stat.note}</p>
                </div>
              );
            })}
          </div>

          {/* Quick actions */}
          <div className="mb-8">
            <h3 className="font-bold text-lg mb-4">Quick actions</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => navigateTo("Leads")}
                className="bg-white border border-[#E8EEE9] rounded-xl p-5 text-left hover:border-[#8FC7A3] hover:shadow-sm transition group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                  <Users size={20} />
                </div>
                <h4 className="font-semibold text-sm">Add new leads</h4>
                <p className="text-xs text-gray-500 mt-2">
                  Organize your contacts and prospects.
                </p>
                <ArrowUpRight
                  size={17}
                  className="ml-auto text-gray-400 group-hover:text-[#32724C]"
                />
              </button>

              <button
                onClick={() => navigateTo("AI Email Writer")}
                className="bg-white border border-[#E8EEE9] rounded-xl p-5 text-left hover:border-[#8FC7A3] hover:shadow-sm transition group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                  <Sparkles size={20} />
                </div>
                <h4 className="font-semibold text-sm">Write with AI</h4>
                <p className="text-xs text-gray-500 mt-2">
                  Create personalized email drafts.
                </p>
                <ArrowUpRight
                  size={17}
                  className="ml-auto text-gray-400 group-hover:text-[#32724C]"
                />
              </button>

              <button
                onClick={() => navigateTo("Campaigns")}
                className="bg-white border border-[#E8EEE9] rounded-xl p-5 text-left hover:border-[#8FC7A3] hover:shadow-sm transition group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                  <Send size={20} />
                </div>
                <h4 className="font-semibold text-sm">Manage campaigns</h4>
                <p className="text-xs text-gray-500 mt-2">
                  Review your outreach campaigns.
                </p>
                <ArrowUpRight
                  size={17}
                  className="ml-auto text-gray-400 group-hover:text-[#32724C]"
                />
              </button>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-[#E8EEE9] rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">Recent activity</h3>

                  <Link
                    href="/activity"
                    className="flex items-center gap-1 text-sm font-semibold text-[#6a9b7d] transition hover:text-[#173b2d]"
                  >
                    View All
                    <ArrowRight size={16} />
                  </Link>
                </div>

                <p className="text-xs text-gray-400 mt-1">
                  Your latest workspace activity
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">
                  {activities.length} activities
                </span>

                {activities.length > 0 && (
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          "Are you sure you want to clear all activity?"
                        )
                      ) {
                        clearActivities();
                      }
                    }}
                    className="text-xs font-semibold text-red-500 hover:text-red-700 transition"
                  >
                    Clear activity
                  </button>
                )}
              </div>
            </div>

            {activities.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-14 h-14 rounded-full bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                  <Mail size={24} />
                </div>

                <h4 className="font-semibold text-sm">Nothing here yet</h4>

                <p className="text-xs text-gray-400 mt-2 max-w-xs">
                  Your activity will appear here when you start adding leads
                  and creating campaigns.
                </p>

                <button
                  onClick={() => navigateTo("Leads")}
                  className="mt-5 text-sm text-[#32724C] font-semibold hover:underline"
                >
                  Get started <ArrowRight size={14} className="inline" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {activities.slice(0, 5).map((activity) => {
                  const Icon =
                    activity.type === "lead"
                      ? Users
                      : activity.type === "campaign"
                      ? Send
                      : FileText;

                  return (
                    <div
                      key={activity.id}
                      className="flex items-center gap-4 border-b border-gray-100 last:border-0 pb-4 last:pb-0"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#EAF5ED] text-[#32724C] flex items-center justify-center shrink-0">
                        <Icon size={18} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold">
                          {activity.title}
                        </h4>

                        <p className="text-xs text-gray-500 mt-1">
                          {activity.description}
                        </p>
                      </div>

                      <span className="text-[11px] text-gray-400 whitespace-nowrap">
                        {getTimeAgo(activity.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="text-center text-xs text-gray-400 mt-10">
            ColdMail © 2026 · Thoughtful outreach starts here.
          </footer>
        </div>
      </main>
    </div>
  );
}