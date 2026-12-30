"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Trash2,
  Users,
  Megaphone,
  FileText,
  Clock,
  Activity as ActivityIcon,
} from "lucide-react";
import {
  getActivities,
  clearActivities,
  type Activity,
} from "../lib/activity";

export default function ActivityPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loadActivities = () => {
      setActivities(getActivities());
    };

    loadActivities();

    window.addEventListener("coldmail-activity-updated", loadActivities);
    window.addEventListener("focus", loadActivities);

    return () => {
      window.removeEventListener("coldmail-activity-updated", loadActivities);
      window.removeEventListener("focus", loadActivities);
    };
  }, []);

  const handleClear = () => {
    if (activities.length === 0) return;

    if (
      window.confirm(
        "Are you sure you want to clear all activity history?"
      )
    ) {
      clearActivities();
      setActivities([]);
    }
  };

  const filteredActivities = activities.filter((activity) =>
    `${activity.title} ${activity.description} ${activity.type}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const getIcon = (type: Activity["type"]) => {
    switch (type) {
      case "lead":
        return <Users size={19} />;
      case "campaign":
        return <Megaphone size={19} />;
      case "draft":
        return <FileText size={19} />;
      default:
        return <ActivityIcon size={19} />;
    }
  };

  const getTime = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Unknown date";

    return parsedDate.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-[#f7f9f7] text-[#173b2d]">
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <Link
          href="/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#668071] transition hover:text-[#173b2d]"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#6a9b7d]">
              <ActivityIcon size={17} />
              Workspace
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              Activity History
            </h1>

            <p className="mt-2 text-sm text-[#819087]">
              Keep track of everything happening in your workspace.
            </p>
          </div>

          <button
            onClick={handleClear}
            disabled={activities.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={16} />
            Clear History
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#e5ece6] bg-white p-5">
            <p className="text-sm text-[#819087]">Total Activities</p>
            <h2 className="mt-2 text-3xl font-bold">
              {activities.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-[#e5ece6] bg-white p-5">
            <p className="text-sm text-[#819087]">Activity Types</p>
            <h2 className="mt-2 text-3xl font-bold">
              {new Set(activities.map((activity) => activity.type)).size}
            </h2>
          </div>
        </div>

        <div className="mb-5 flex items-center gap-3 rounded-xl border border-[#e5ece6] bg-white px-4 py-3">
          <Search size={18} className="text-[#91a197]" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity history..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#a1afa5]"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e5ece6] bg-white">
          <div className="border-b border-[#edf1ed] px-5 py-4">
            <h2 className="font-semibold">All Activities</h2>
            <p className="mt-1 text-xs text-[#91a197]">
              {filteredActivities.length} activities found
            </p>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eff5ef] text-[#71947b]">
                <Clock size={25} />
              </div>

              <h3 className="font-semibold">
                {search ? "No matching activities" : "No activities yet"}
              </h3>

              <p className="mt-2 text-sm text-[#91a197]">
                {search
                  ? "Try searching with another keyword."
                  : "Your workspace activities will appear here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#edf1ed]">
              {filteredActivities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-4 px-5 py-5 transition hover:bg-[#fafcf9]"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eff5ef] text-[#648b70]">
                    {getIcon(activity.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-[#234532]">
                      {activity.title}
                    </h3>

                    <p className="mt-1 text-sm text-[#819087]">
                      {activity.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-[#eff5ef] px-2.5 py-1 text-xs font-medium capitalize text-[#648b70]">
                        {activity.type}
                      </span>

                      <span className="text-xs text-[#9aa79e]">
                        {getTime(activity.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}