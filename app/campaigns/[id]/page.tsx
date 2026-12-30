"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Megaphone,
  Calendar,
  Users,
  Mail,
  CalendarClock,
  Check,
  ShieldCheck,
  Send,
  Eye,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/LoadingState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { addActivity } from "@/app/lib/activity";
import { formatDate } from "@/lib/utils";
import type { Campaign, CampaignStatus, EmailSequence, EntityId, Lead } from "@/lib/types";

const EMPTY_CAMPAIGNS: Campaign[] = [];
const EMPTY_LEADS: Lead[] = [];
const EMPTY_SEQUENCES: EmailSequence[] = [];

function CampaignDetailsContent() {
  const toast = useToast();
  const toastError = toast.error;
  const toastInfo = toast.info;
  const params = useParams<{ id: string }>();
  const targetId = decodeURIComponent(params.id || "");

  const [campaigns, setCampaigns] = useLocalStorageValue<Campaign[]>(
    STORAGE_KEYS.campaigns,
    EMPTY_CAMPAIGNS
  );
  const [leads, setLeads] = useLocalStorageValue<Lead[]>(STORAGE_KEYS.leads, EMPTY_LEADS);
  const [sequences, setSequences] = useLocalStorageValue<EmailSequence[]>(
    STORAGE_KEYS.sequences,
    EMPTY_SEQUENCES
  );

  const safeCampaigns = Array.isArray(campaigns) ? campaigns : EMPTY_CAMPAIGNS;
  const safeLeads = Array.isArray(leads) ? leads : EMPTY_LEADS;
  const safeSequences = Array.isArray(sequences) ? sequences : EMPTY_SEQUENCES;

  const [campaignLoaded, setCampaignLoaded] = useState(false);
  const [confirmActivate, setConfirmActivate] = useState(false);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [showSendReview, setShowSendReview] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewData, setReviewData] = useState<{
    recipients: Array<{ id: string; name: string; email: string; status: string; eligibleBySuppressionChecks: boolean }>;
    selectedAccount: { id: string; email: string; provider: string; status: string; is_default: boolean } | null;
    sendingEnabled: boolean;
    permissionTrackingAvailable: boolean;
  } | null>(null);
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [draftLoadedFor, setDraftLoadedFor] = useState<string | null>(null);
  const [draftSaveState, setDraftSaveState] = useState<"loading" | "saved" | "saving" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    async function loadWorkspaceData() {
      try {
        const [campaignResponse, leadsResponse, sequencesResponse] = await Promise.all([
          fetch(`/api/campaigns/${encodeURIComponent(targetId)}`, { cache: "no-store" }),
          fetch("/api/leads?limit=100", { cache: "no-store" }),
          fetch("/api/sequences", { cache: "no-store" }),
        ]);
        if (!campaignResponse.ok) throw new Error("Campaign could not be loaded.");
        if (!leadsResponse.ok) throw new Error("Leads could not be loaded.");
        if (!sequencesResponse.ok) throw new Error("Sequences could not be loaded.");
        const [campaignResult, leadsResult, sequencesResult] = await Promise.all([
          campaignResponse.json(),
          leadsResponse.json(),
          sequencesResponse.json(),
        ]);
        if (cancelled) return;
        const row = campaignResult.campaign as Record<string, unknown>;
        const recipientRows = Array.isArray(row.campaign_recipients)
          ? row.campaign_recipients as Array<{ lead_id: string }>
          : [];
        const loadedCampaign: Campaign = {
          id: String(row.id),
          name: String(row.name || ""),
          description: String(row.description || ""),
          status: row.status as CampaignStatus,
          sequenceId: row.sequence_id ? String(row.sequence_id) : undefined,
          leadIds: recipientRows.map((recipient) => recipient.lead_id),
          createdAt: String(row.created_at || new Date().toISOString()),
          updatedAt: row.updated_at ? String(row.updated_at) : undefined,
        };
        setCampaigns((previous) => [
          loadedCampaign,
          ...(Array.isArray(previous) ? previous.filter((item) => String(item.id) !== targetId) : []),
        ]);
        const leadRows = Array.isArray(leadsResult.leads) ? leadsResult.leads as Array<Record<string, unknown>> : [];
        setLeads(leadRows.map((lead) => ({
          id: String(lead.id),
          name: String(lead.name || ""),
          email: String(lead.email || ""),
          company: String(lead.company || ""),
          jobTitle: String(lead.job_title || ""),
          phone: String(lead.phone || ""),
          website: String(lead.website || ""),
          status: lead.status as Lead["status"],
          tags: Array.isArray(lead.tags) ? lead.tags as string[] : [],
          notes: String(lead.notes || ""),
          createdAt: String(lead.created_at || ""),
          updatedAt: String(lead.updated_at || ""),
        })));
        const sequenceRows = Array.isArray(sequencesResult.sequences) ? sequencesResult.sequences as Array<Record<string, unknown>> : [];
        setSequences(sequenceRows.map((sequence) => {
          const steps = Array.isArray(sequence.sequence_steps) ? sequence.sequence_steps as Array<Record<string, unknown>> : [];
          return {
            id: String(sequence.id),
            name: String(sequence.name || ""),
            description: String(sequence.description || ""),
            status: sequence.status as EmailSequence["status"],
            steps: steps.length,
            emailSteps: steps.map((step) => ({
              id: String(step.id),
              subject: String(step.subject || ""),
              content: String(step.content || ""),
              delay: Number(step.delay_days || 0),
            })),
            createdAt: String(sequence.created_at || ""),
            updatedAt: sequence.updated_at ? String(sequence.updated_at) : undefined,
          };
        }));
        setCampaignLoaded(true);
      } catch (error) {
        if (!cancelled) {
          toastError("Campaign data could not be loaded", error instanceof Error ? error.message : "Please refresh and try again.");
          setCampaignLoaded(true);
        }
      }
    }
    void loadWorkspaceData();
    return () => { cancelled = true; };
  }, [targetId, setCampaigns, setLeads, setSequences, toastError]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/campaigns/${encodeURIComponent(targetId)}/draft`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the saved campaign email.");
        return response.json();
      })
      .then((result: { draft?: { subject?: string; body?: string } | null }) => {
        if (cancelled) return;
        setEmailSubject(result.draft?.subject || "");
        setEmailBody(result.draft?.body || "");
        setDraftSaveState("saved");
        setDraftLoadedFor(targetId);
      })
      .catch(() => {
        if (cancelled) return;
        setDraftSaveState("error");
        setDraftLoadedFor(targetId);
      });
    return () => { cancelled = true; };
  }, [targetId]);

  useEffect(() => {
    if (draftLoadedFor !== targetId) return;
    const timeout = window.setTimeout(async () => {
      setDraftSaveState("saving");
      try {
        const response = await fetch(`/api/campaigns/${encodeURIComponent(targetId)}/draft`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: emailSubject, body: emailBody }),
        });
        if (!response.ok) throw new Error("Draft save failed.");
        setDraftSaveState("saved");
      } catch {
        setDraftSaveState("error");
      }
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [draftLoadedFor, targetId, emailSubject, emailBody]);

  const campaign = safeCampaigns.find((item) => String(item.id) === targetId);

  async function updateCampaign(patch: Partial<Campaign>, message?: string) {
    if (!campaign) return;
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.sequenceId !== undefined) payload.sequenceId = patch.sequenceId || null;
    try {
      const response = await fetch(`/api/campaigns/${encodeURIComponent(targetId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Campaign update failed.");
      const now = new Date().toISOString();
      setCampaigns((prev) =>
        (Array.isArray(prev) ? prev : []).map((item) =>
          String(item.id) === String(campaign.id)
            ? { ...item, ...patch, updatedAt: now }
            : item
        )
      );
      if (message) {
        addActivity("Campaign updated", message, "campaign");
        toast.success("Campaign updated", message);
      }
    } catch (error) {
      toast.error("Campaign update failed", error instanceof Error ? error.message : "Please try again.");
    }
  }

  async function openCampaignReview() {
    setShowSendReview(true);
    setReviewLoading(true);
    setReviewData(null);
    try {
      const response = await fetch(`/api/campaigns/${encodeURIComponent(targetId)}/review`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Campaign review could not be loaded.");
      setReviewData(result);
    } catch (error) {
      toast.error("Campaign review failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setReviewLoading(false);
    }
  }

  function handleStatusChange(nextStatus: CampaignStatus) {
    if (!campaign) return;
    if (nextStatus === "Active") {
      setConfirmActivate(true);
      return;
    }
    updateCampaign(
      { status: nextStatus },
      `"${campaign.name}" status changed to ${nextStatus}.`
    );
  }

  async function toggleLeadAssignment(leadId: EntityId) {
    if (!campaign) return;
    const current = new Set((campaign.leadIds || []).map((id) => String(id)));
    const key = String(leadId);
    const nextIds = current.has(key)
      ? (campaign.leadIds || []).filter((id) => String(id) !== key)
      : [...(campaign.leadIds || []), leadId];
    try {
      const response = await fetch(`/api/campaigns/${encodeURIComponent(targetId)}/recipients`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadIds: nextIds.map(String) }),
      });
      const result = await response.json() as { recipientIds?: string[]; excludedCount?: number; message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Recipient assignment failed.");
      setCampaigns((prev) => (Array.isArray(prev) ? prev : []).map((item) =>
        String(item.id) === targetId ? { ...item, leadIds: result.recipientIds || [] } : item
      ));
      if ((result.excludedCount || 0) > 0) {
        toastInfo("Some recipients were excluded", result.message);
      }
    } catch (error) {
      toast.error("Recipient update failed", error instanceof Error ? error.message : "Please try again.");
    }
  }

  if (!campaignLoaded) {
    return (
      <AppShell title="Campaign" breadcrumb="Workspace / Campaigns">
        <LoadingState label="Loading campaign data..." />
      </AppShell>
    );
  }

  if (!campaign) {
    return (
      <AppShell title="Campaign not found" breadcrumb="Workspace / Campaigns">
        <Card className="p-8 text-center">
          <h2 className="text-lg font-bold text-[#14241E]">Campaign not found</h2>
          <p className="mt-2 text-sm text-[#66786E]">
            This campaign may have been deleted or does not exist.
          </p>
          <Link href="/campaigns" className="mt-5 inline-block">
            <Button variant="secondary">
              <ArrowLeft size={15} /> Back to Campaigns
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const assignedSet = new Set((campaign.leadIds || []).map((id) => String(id)));

  return (
    <AppShell
      title={campaign.name}
      breadcrumb="Workspace / Campaigns / Details"
      actions={
        <Link href="/campaigns">
          <Button variant="secondary" size="sm">
            <ArrowLeft size={15} /> Back to Campaigns
          </Button>
        </Link>
      }
    >
      <Card className="mb-6 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-[#14241E]">{campaign.name}</h2>
                <Badge variant={getStatusBadgeVariant(campaign.status)}>
                  {campaign.status}
                </Badge>
              </div>
              <p className="mt-1.5 text-sm text-[#66786E]">
                {campaign.description || "No description provided."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#7D8E84]">
                Linked sequence
              </label>
              <select
                value={campaign.sequenceId ? String(campaign.sequenceId) : ""}
                onChange={(e) =>
                  updateCampaign(
                    { sequenceId: e.target.value || undefined },
                    `Updated sequence assignment for "${campaign.name}".`
                  )
                }
                className="rounded-lg border border-[#DCE5DE] bg-white px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
              >
                <option value="">None selected</option>
                {safeSequences.map((seq) => (
                  <option key={String(seq.id)} value={String(seq.id)}>
                    {seq.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#7D8E84]">
                Status
              </label>
              <select
                value={campaign.status}
                onChange={(e) => handleStatusChange(e.target.value as CampaignStatus)}
                className="rounded-lg border border-[#DCE5DE] bg-white px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
              >
                <option value="Draft">Draft</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Created on" value={formatDate(campaign.createdAt)} icon={Calendar} />
        <StatCard title="Campaign status" value={campaign.status} icon={Megaphone} />
        <StatCard title="Assigned leads" value={assignedSet.size} icon={Users} />
      </div>

      {/* Lead Assignment */}
      <Card className="mb-6 p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#14241E]">
              Campaign Recipients
            </h3>
            <p className="mt-0.5 text-xs text-[#7D8E84]">
              Select which leads belong to this campaign. Unsubscribed/bounced
              contacts are automatically flagged.
            </p>
          </div>
          <Link href="/leads">
            <Button variant="secondary" size="sm">
              Manage Leads
            </Button>
          </Link>
        </div>

        {safeLeads.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D3E0D7] bg-[#FAFCFA] p-6 text-center text-xs text-[#7D8E84]">
            No leads available yet. Add leads first to assign them to this campaign.
          </p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {safeLeads.map((lead) => {
              const selected = assignedSet.has(String(lead.id));
              const suppressed =
                lead.status === "unsubscribed" || lead.status === "bounced";
              return (
                <button
                  key={String(lead.id)}
                  type="button"
                  onClick={() => toggleLeadAssignment(lead.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    selected
                      ? "border-[#62B98B] bg-[#F0F8F3]"
                      : "border-[#E5ECE6] bg-white hover:bg-[#FAFCFA]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "border-[#173D30] bg-[#173D30] text-white"
                          : "border-[#C5D2C9] bg-white"
                      }`}
                    >
                      {selected && <Check size={12} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#14241E]">
                        {lead.name}
                      </p>
                      <p className="truncate text-xs text-[#66786E]">
                        {lead.email} · {lead.company}
                      </p>
                    </div>
                  </div>
                  <Badge variant={suppressed ? "danger" : getStatusBadgeVariant(lead.status || "new")}>
                    <span className="capitalize">{lead.status || "new"}</span>
                  </Badge>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="mb-6 p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-[#14241E]">Campaign Email</h3>
            <p className="mt-1 text-xs text-[#7D8E84]">
              Write the message for this campaign and preview it before proceeding.
            </p>
          </div>
          <Button
            onClick={() => void openCampaignReview()}
            disabled={assignedSet.size === 0}
          >
            <Send size={15} /> Send Campaign
          </Button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#66786E]">Subject</label>
            <input
              value={emailSubject}
              onChange={(event) => setEmailSubject(event.target.value)}
              placeholder="Write your email subject"
              maxLength={300}
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#66786E]">Email message</label>
            <textarea
              value={emailBody}
              onChange={(event) => setEmailBody(event.target.value)}
              placeholder="Write your campaign email here..."
              rows={7}
              maxLength={20000}
              className="w-full resize-y rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#7D8E84]">
              {assignedSet.size} recipient{assignedSet.size === 1 ? "" : "s"} assigned ·
              {" "}{safeLeads.filter((lead) => assignedSet.has(String(lead.id)) &&
                lead.status !== "unsubscribed" && lead.status !== "bounced").length} not marked unsubscribed or bounced
              </p>
              <p className={`mt-1 text-xs ${draftSaveState === "error" ? "text-red-600" : "text-[#7D8E84]"}`} aria-live="polite">
                {draftSaveState === "loading" ? "Loading saved email..." : draftSaveState === "saving" ? "Saving..." : draftSaveState === "saved" ? "Saved to your account" : "Could not save to your account"}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowEmailPreview((value) => !value)}
              disabled={!emailSubject.trim() && !emailBody.trim()}
            >
              <Eye size={14} /> {showEmailPreview ? "Hide preview" : "Preview email"}
            </Button>
          </div>
          {showEmailPreview && (
            <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFCFA] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7D8E84]">Email preview</p>
              <p className="mt-2 text-sm font-semibold text-[#14241E]">
                {emailSubject || "(No subject yet)"}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#42564A]">
                {emailBody || "(No message yet)"}
              </p>
            </div>
          )}
        </div>
      </Card>

      {showSendReview && (
        <Card className="mb-6 border border-[#DCE5DE] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#14241E]">Campaign review</h3>
              <p className="mt-1 text-xs text-[#66786E]">Review the sender and recipient eligibility before any delivery can be considered.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setShowSendReview(false)}>Close review</Button>
          </div>

          {reviewLoading ? (
            <div className="py-6"><LoadingState label="Checking recipients and sender..." /></div>
          ) : reviewData ? (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-[#FAFCFA] p-3">
                  <p className="text-xs text-[#7D8E84]">Assigned recipients</p>
                  <p className="mt-1 text-xl font-bold text-[#14241E]">{reviewData.recipients.length}</p>
                </div>
                <div className="rounded-lg bg-[#FAFCFA] p-3">
                  <p className="text-xs text-[#7D8E84]">Pass suppression checks</p>
                  <p className="mt-1 text-xl font-bold text-[#14241E]">{reviewData.recipients.filter((recipient) => recipient.eligibleBySuppressionChecks).length}</p>
                </div>
                <div className="rounded-lg bg-[#FAFCFA] p-3">
                  <p className="text-xs text-[#7D8E84]">Excluded</p>
                  <p className="mt-1 text-xl font-bold text-[#14241E]">{reviewData.recipients.filter((recipient) => !recipient.eligibleBySuppressionChecks).length}</p>
                </div>
              </div>

              <div className="rounded-lg border border-[#E5ECE6] p-4">
                <p className="text-xs font-semibold text-[#66786E]">Sending account</p>
                {reviewData.selectedAccount ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#14241E]">{reviewData.selectedAccount.email} · {reviewData.selectedAccount.provider}</span>
                    <Badge variant={reviewData.selectedAccount.status === "connected" ? "success" : "warning"}>{reviewData.selectedAccount.status}</Badge>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-amber-700">No sending account is selected for this campaign.</p>
                )}
              </div>

              <div className="rounded-lg border border-[#E5ECE6]">
                <p className="border-b border-[#E5ECE6] px-4 py-3 text-xs font-semibold text-[#66786E]">Recipient eligibility</p>
                <div className="max-h-64 divide-y divide-[#EEF3EF] overflow-y-auto">
                  {reviewData.recipients.map((recipient) => (
                    <div key={recipient.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#14241E]">{recipient.name}</p>
                        <p className="truncate text-xs text-[#7D8E84]">{recipient.email}</p>
                      </div>
                      <Badge variant={recipient.eligibleBySuppressionChecks ? "success" : "danger"}>
                        {recipient.eligibleBySuppressionChecks ? "Passes suppression checks" : "Excluded"}
                      </Badge>
                    </div>
                  ))}
                  {reviewData.recipients.length === 0 && (
                    <p className="px-4 py-5 text-sm text-[#7D8E84]">No recipients are assigned.</p>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold">Delivery is not available yet</p>
                <p className="mt-1 text-xs leading-5">The current database does not record recipient permission, so passing suppression checks does not prove that a contact agreed to receive outreach. Add permission records and review the applicable email rules before enabling delivery. No emails will be sent from this review.</p>
                <p className="mt-2 text-xs">Server sending switch: {reviewData.sendingEnabled ? "enabled" : "disabled"} · Permission tracking: not implemented</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-red-600">Could not load the review details. Close this panel and try again.</p>
          )}
        </Card>
      )}

      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#173D30]">
          <ShieldCheck size={17} />
          Quick Workspace Links
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link
            href="/sequences"
            className="rounded-xl border border-[#E5ECE6] bg-[#FAFCFA] p-4 transition hover:border-[#8FC7A3] hover:bg-white"
          >
            <CalendarClock size={19} className="mb-2 text-[#32724C]" />
            <h4 className="text-sm font-semibold text-[#14241E]">Edit Sequences</h4>
            <p className="mt-1 text-xs text-[#66786E]">
              Configure multi-step subjects, messages, and delays.
            </p>
          </Link>
          <Link
            href="/writer"
            className="rounded-xl border border-[#E5ECE6] bg-[#FAFCFA] p-4 transition hover:border-[#8FC7A3] hover:bg-white"
          >
            <Mail size={19} className="mb-2 text-[#32724C]" />
            <h4 className="text-sm font-semibold text-[#14241E]">AI Email Writer</h4>
            <p className="mt-1 text-xs text-[#66786E]">
              Generate personalized variations for your recipients.
            </p>
          </Link>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmActivate}
        onClose={() => setConfirmActivate(false)}
        onConfirm={() => {
          setConfirmActivate(false);
          updateCampaign(
            { status: "Active" },
            `"${campaign.name}" marked Active. Real sending stays disabled unless EMAIL_SENDING_ENABLED=true and OAuth is connected.`
          );
        }}
        title="Confirm campaign activation"
        description="Automated email sending remains safely disabled by default until you connect an OAuth email account and set EMAIL_SENDING_ENABLED=true on the server. Mark this campaign as Active?"
        confirmLabel="Confirm & Activate"
        variant="primary"
      />
    </AppShell>
  );
}

export default function CampaignDetailsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Campaign" breadcrumb="Workspace / Campaigns">
          <LoadingState label="Loading campaign..." />
        </AppShell>
      }
    >
      <CampaignDetailsContent />
    </Suspense>
  );
}
