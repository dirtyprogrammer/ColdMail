"use client";

import { useState } from "react";
import {
  Search,
  Trash2,
  Users,
  Megaphone,
  FileText,
  Clock,
  Activity as ActivityIcon,
  CalendarClock,
  Settings,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { clearActivities } from "@/app/lib/activity";
import { formatDateTime } from "@/lib/utils";
import type { Activity } from "@/lib/types";

const EMPTY_ACTIVITIES: Activity[] = [];

export default function ActivityPage() {
  const toast = useToast();
  const [activities] = useLocalStorageValue<Activity[]>(
    STORAGE_KEYS.activity,
    EMPTY_ACTIVITIES
  );
  const safeActivities = Array.isArray(activities)
    ? activities
    : EMPTY_ACTIVITIES;

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredActivities = safeActivities.filter((activity) => {
    const matchesType = typeFilter === "all" || activity.type === typeFilter;
    const matchesSearch = `${activity.title} ${activity.description} ${activity.type}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesType && matchesSearch;
  });

  const uniqueTypes = Array.from(
    new Set(safeActivities.map((item) => item.type))
  );

  const getIcon = (type: Activity["type"]) => {
    switch (type) {
      case "lead":
        return <Users size={18} />;
      case "campaign":
        return <Megaphone size={18} />;
      case "sequence":
        return <CalendarClock size={18} />;
      case "settings":
      case "account":
        return <Settings size={18} />;
      case "draft":
      case "template":
        return <FileText size={18} />;
      default:
        return <ActivityIcon size={18} />;
    }
  };

  return (
    <AppShell
      title="Activity History"
      breadcrumb="Workspace / Activity"
      description="Keep track of everything happening in your workspace."
      actions={
        <Button
          variant="secondary"
          disabled={safeActivities.length === 0}
          onClick={() => setConfirmClear(true)}
          className="border-red-200 text-red-600 hover:bg-red-50"
        >
          <Trash2 size={15} />
          Clear history
        </Button>
      }
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total activities"
          value={safeActivities.length}
          note="Logged workspace events"
          icon={ActivityIcon}
        />
        <StatCard
          title="Activity types"
          value={uniqueTypes.length}
          note="Event categories tracked"
          icon={Clock}
        />
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity history..."
            className="w-full rounded-xl border border-[#DCE5DE] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#62B98B]"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-[#DCE5DE] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#62B98B]"
        >
          <option value="all">All types</option>
          {uniqueTypes.map((type) => (
            <option key={type} value={type} className="capitalize">
              {type}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-[#EEF3EF] px-5 py-4">
          <h2 className="font-bold text-[#14241E]">All Activities</h2>
          <p className="mt-1 text-xs text-[#7D8E84]">
            {filteredActivities.length} activit{filteredActivities.length === 1 ? "y" : "ies"} found
          </p>
        </div>

        {filteredActivities.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={search || typeFilter !== "all" ? "No matching activities" : "No activities yet"}
            description={
              search || typeFilter !== "all"
                ? "Try adjusting your search or filter."
                : "Your workspace activities will appear here."
            }
          />
        ) : (
          <div className="divide-y divide-[#EEF3EF]">
            {filteredActivities.map((activity) => (
              <div
                key={String(activity.id)}
                className="flex items-start gap-4 px-5 py-4 transition hover:bg-[#FAFCFA]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
                  {getIcon(activity.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[#14241E]">
                    {activity.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#66786E]">
                    {activity.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3">
                    <Badge variant="mint">
                      <span className="capitalize">{activity.type}</span>
                    </Badge>
                    <span className="text-xs text-[#8B9C92]">
                      {formatDateTime(activity.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearActivities();
          setConfirmClear(false);
          toast.success("Activity history cleared");
        }}
        title="Clear activity history?"
        description="Are you sure you want to clear all recorded workspace activities?"
        confirmLabel="Clear history"
      />
    </AppShell>
  );
}
