"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Megaphone,
  Trash2,
  Mail,
  Users,
  Calendar,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { addActivity } from "@/app/lib/activity";
import { formatDate } from "@/lib/utils";
import type { Campaign } from "@/lib/types";

const EMPTY_CAMPAIGNS: Campaign[] = [];

export default function CampaignsPage() {
  const toast = useToast();
  const showToastError = toast.error;
  const [campaigns, setCampaigns] = useLocalStorageValue<Campaign[]>(
    STORAGE_KEYS.campaigns,
    EMPTY_CAMPAIGNS
  );
  const safeCampaigns = Array.isArray(campaigns) ? campaigns : EMPTY_CAMPAIGNS;

  useEffect(() => {
    let cancelled = false;
    async function loadCampaigns() {
      try {
        const response = await fetch("/api/campaigns", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load campaigns from your account.");
        const result = await response.json() as { campaigns?: Array<Record<string, unknown>> };
        if (cancelled) return;
        const rows = Array.isArray(result.campaigns) ? result.campaigns : [];
        const mapped: Campaign[] = rows.map((row) => ({
          id: String(row.id),
          name: String(row.name || ""),
          description: String(row.description || ""),
          status: row.status as Campaign["status"],
          sequenceId: row.sequence_id ? String(row.sequence_id) : undefined,
          leadIds: [],
          createdAt: String(row.created_at || new Date().toISOString()),
          updatedAt: row.updated_at ? String(row.updated_at) : undefined,
        }));
        setCampaigns(mapped);
      } catch (error) {
        if (!cancelled) {
          showToastError("Campaigns could not be refreshed", error instanceof Error ? error.message : "Please try again.");
        }
      }
    }
    void loadCampaigns();
    return () => { cancelled = true; };
  }, [setCampaigns, showToastError]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState<Campaign | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Name required", "Please enter a campaign name.");
      return;
    }

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName, description: description.trim(), status: "Draft" }),
      });
      const result = await response.json() as { campaign?: Record<string, unknown>; error?: string };
      if (!response.ok || !result.campaign) {
        throw new Error(result.error || "Campaign could not be created.");
      }
      const row = result.campaign;
      const newCampaign: Campaign = {
        id: String(row.id),
        name: String(row.name || trimmedName),
        description: String(row.description || ""),
        status: row.status as Campaign["status"],
        leadIds: [],
        createdAt: String(row.created_at || new Date().toISOString()),
        updatedAt: row.updated_at ? String(row.updated_at) : undefined,
      };
      setCampaigns((prev) => [newCampaign, ...(Array.isArray(prev) ? prev.filter((item) => String(item.id) !== String(newCampaign.id)) : [])]);
    addActivity(
      "New campaign created",
      `${newCampaign.name} was added to your campaigns.`,
      "campaign"
    );
    toast.success("Campaign created", newCampaign.name);

      setName("");
      setDescription("");
      setShowModal(false);
    } catch (error) {
      toast.error("Campaign creation failed", error instanceof Error ? error.message : "Please try again.");
    }
  }

  async function handleDeleteConfirm() {
    if (!campaignToDelete) return;
    try {
      const response = await fetch(`/api/campaigns/${encodeURIComponent(String(campaignToDelete.id))}`, {
        method: "DELETE",
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Campaign could not be deleted.");
      setCampaigns((prev) =>
        (Array.isArray(prev) ? prev : []).filter(
          (item) => String(item.id) !== String(campaignToDelete.id)
        )
      );
    addActivity(
      "Campaign deleted",
      `${campaignToDelete.name} was removed from your campaigns.`,
      "campaign"
    );
      toast.success("Campaign deleted", campaignToDelete.name);
      setCampaignToDelete(null);
    } catch (error) {
      toast.error("Campaign deletion failed", error instanceof Error ? error.message : "Please try again.");
    }
  }

  const filteredCampaigns = safeCampaigns.filter((campaign) => {
    const matchesStatus =
      statusFilter === "all" ||
      campaign.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesSearch = `${campaign.name} ${campaign.description}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <AppShell
      title="Campaigns"
      breadcrumb="Workspace / Campaigns"
      description="Organize and manage your email outreach campaigns."
      actions={
        <Button onClick={() => setShowModal(true)}>
          <Plus size={16} />
          Create campaign
        </Button>
      }
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total campaigns"
          value={safeCampaigns.length}
          note="All workspace campaigns"
          icon={Megaphone}
        />
        <StatCard
          title="Active campaigns"
          value={safeCampaigns.filter((c) => c.status === "Active").length}
          note="Currently marked active"
          icon={Mail}
        />
        <StatCard
          title="Completed campaigns"
          value={safeCampaigns.filter((c) => c.status === "Completed").length}
          note="Finished outreach runs"
          icon={Users}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[#EEF3EF] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#14241E]">All campaigns</h2>
            <p className="mt-0.5 text-xs text-[#7D8E84]">
              {filteredCampaigns.length} campaign{filteredCampaigns.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#DCE5DE] bg-white px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
            >
              <option value="all">All statuses</option>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Completed">Completed</option>
            </select>
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="w-full rounded-lg border border-[#DCE5DE] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#62B98B] sm:w-60"
              />
            </div>
          </div>
        </div>

        {filteredCampaigns.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title={search || statusFilter !== "all" ? "No campaigns found" : "No campaigns yet"}
            description={
              search || statusFilter !== "all"
                ? "Try a different search term or status filter."
                : "Create your first campaign to organize leads and sequences."
            }
            action={
              !search &&
              statusFilter === "all" && (
                <Button size="sm" onClick={() => setShowModal(true)}>
                  <Plus size={15} /> Create campaign
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-[#EEF3EF]">
            {filteredCampaigns.map((campaign) => (
              <div
                key={String(campaign.id)}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FAFCFA] sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
                    <Megaphone size={19} />
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/campaigns/${encodeURIComponent(String(campaign.id))}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#14241E] transition hover:text-[#245B3D]"
                    >
                      <span className="truncate">{campaign.name}</span>
                      <ArrowUpRight size={14} className="shrink-0 text-gray-400" />
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs text-[#66786E]">
                      {campaign.description || "No description provided"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#8B9C92]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} />
                        Created {formatDate(campaign.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={12} />
                        {campaign.leadIds?.length || 0} leads assigned
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <Badge variant={getStatusBadgeVariant(campaign.status)}>
                    {campaign.status}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => setCampaignToDelete(campaign)}
                    aria-label={`Delete ${campaign.name}`}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Create campaign"
        description="Set up a new outreach campaign in your workspace."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Campaign name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SaaS Startup Outreach"
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this campaign about?"
              rows={3}
              className="w-full resize-none rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Create campaign</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(campaignToDelete)}
        onClose={() => setCampaignToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete campaign?"
        description={
          campaignToDelete
            ? `Are you sure you want to delete "${campaignToDelete.name}"?`
            : ""
        }
        confirmLabel="Delete campaign"
      />
    </AppShell>
  );
}
