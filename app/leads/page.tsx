"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Trash2,
  Pencil,
  Upload,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { addActivity, deleteActivity } from "@/app/lib/activity";
import { leadsToCsv, parseLeadsCsv } from "@/lib/csv";
import { downloadFile, formatDate, isValidEmail } from "@/lib/utils";
import type { Lead, LeadStatus } from "@/lib/types";

const EMPTY_LEADS: Lead[] = [];
const PAGE_SIZE = 15;

type LeadRow = {
  id: string; name: string; email: string; company: string;
  job_title?: string | null; phone?: string | null; website?: string | null;
  status?: LeadStatus | null; tags?: string[] | null; notes?: string | null;
  created_at?: string | null; updated_at?: string | null;
};
function mapLeadRow(row: LeadRow): Lead {
  return {
    id: row.id, name: row.name, email: row.email, company: row.company,
    jobTitle: row.job_title || undefined, phone: row.phone || undefined,
    website: row.website || undefined, status: row.status || "new",
    tags: row.tags || [], notes: row.notes || "",
    createdAt: row.created_at || undefined, updatedAt: row.updated_at || undefined,
  };
}
async function apiError(response: Response, fallback: string): Promise<string> {
  const body = await response.json().catch(() => null);
  return typeof body?.error === "string" ? body.error : fallback;
}

export default function LeadsPage() {
  const toast = useToast();
  const showToastError = toast.error;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [leads, setLeads] = useState<Lead[]>(EMPTY_LEADS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const safeLeads = Array.isArray(leads) ? leads : EMPTY_LEADS;

  const refreshLeads = async () => {
    const rows: LeadRow[] = [];
    let pageNumber = 1;
    let total = 0;
    do {
      const response = await fetch(`/api/leads?page=${pageNumber}&limit=100`, { cache: "no-store" });
      if (!response.ok) throw new Error(await apiError(response, "Could not load leads."));
      const body = await response.json();
      const batch = Array.isArray(body.leads) ? body.leads as LeadRow[] : [];
      rows.push(...batch);
      total = Number(body.pagination?.total ?? rows.length);
      pageNumber += 1;
    } while (rows.length < total);
    setLeads(rows.map(mapLeadRow));
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/leads?page=1&limit=100", { cache: "no-store" });
        if (!response.ok) throw new Error(await apiError(response, "Could not load leads."));
        const body = await response.json();
        let rows = Array.isArray(body.leads) ? body.leads as LeadRow[] : [];
        let total = Number(body.pagination?.total ?? rows.length);
        const migrationKey = "coldmail-leads-migrated-to-supabase";
        if (total === 0 && !window.localStorage.getItem(migrationKey)) {
          const raw = window.localStorage.getItem("coldmail-leads");
          const legacy = raw ? JSON.parse(raw) as Lead[] : [];
          if (Array.isArray(legacy)) {
            for (const lead of legacy) {
              const migrated = await fetch("/api/leads", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: lead.name, email: lead.email, company: lead.company || "Unknown",
                  jobTitle: lead.jobTitle || "", phone: lead.phone || "", website: lead.website || "",
                  status: lead.status || "new", tags: lead.tags || [], notes: lead.notes || "",
                }),
              });
              if (!migrated.ok && migrated.status !== 409) {
                throw new Error(await apiError(migrated, "Could not migrate existing leads."));
              }
            }
          }
          window.localStorage.setItem(migrationKey, "true");
          const refreshed = await fetch("/api/leads?page=1&limit=100", { cache: "no-store" });
          if (!refreshed.ok) throw new Error(await apiError(refreshed, "Could not reload leads."));
          const refreshedBody = await refreshed.json();
          rows = Array.isArray(refreshedBody.leads) ? refreshedBody.leads as LeadRow[] : [];
          total = Number(refreshedBody.pagination?.total ?? rows.length);
        } else if (total > 0) window.localStorage.setItem(migrationKey, "true");

        const allRows = [...rows];
        let nextPage = 2;
        while (allRows.length < total) {
          const next = await fetch(`/api/leads?page=${nextPage}&limit=100`, { cache: "no-store" });
          if (!next.ok) throw new Error(await apiError(next, "Could not load all leads."));
          const nextBody = await next.json();
          const batch = Array.isArray(nextBody.leads) ? nextBody.leads as LeadRow[] : [];
          allRows.push(...batch);
          if (batch.length === 0) break;
          nextPage += 1;
        }
        if (!cancelled) setLeads(allRows.map(mapLeadRow));
      } catch (error) {
        if (!cancelled) showToastError("Could not load leads", error instanceof Error ? error.message : "Please refresh and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [showToastError]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name" | "company">("newest");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [status, setStatus] = useState<LeadStatus>("new");
  const [tagsText, setTagsText] = useState("");
  const [notes, setNotes] = useState("");

  function openAddModal() {
    setEditingLead(null);
    setName("");
    setEmail("");
    setCompany("");
    setJobTitle("");
    setStatus("new");
    setTagsText("");
    setNotes("");
    setShowForm(true);
  }

  function openEditModal(lead: Lead) {
    setEditingLead(lead);
    setName(lead.name);
    setEmail(lead.email);
    setCompany(lead.company);
    setJobTitle(lead.jobTitle || "");
    setStatus(lead.status || "new");
    setTagsText((lead.tags || []).join(", "));
    setNotes(lead.notes || "");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCompany = company.trim();
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (!trimmedName || !trimmedEmail || !trimmedCompany) {
      toast.error("Missing required fields", "Please enter name, email, and company.");
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      toast.error("Invalid email", "Please enter a valid email address.");
      return;
    }

    const duplicate = safeLeads.some(
      (item) =>
        item.email.toLowerCase() === trimmedEmail &&
        (!editingLead || String(item.id) !== String(editingLead.id))
    );

    if (duplicate) {
      toast.error("Duplicate lead", "A lead with this email already exists.");
      return;
    }

    const payload = { name: trimmedName, email: trimmedEmail, company: trimmedCompany, jobTitle: jobTitle.trim(), status, tags, notes: notes.trim() };
    setSaving(true);
    try {
      const response = await fetch(editingLead ? `/api/leads/${encodeURIComponent(String(editingLead.id))}` : "/api/leads", {
        method: editingLead ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await apiError(response, "Could not save this lead."));
      await refreshLeads();
      if (editingLead) {
        addActivity("Lead updated", `${trimmedName} (${trimmedCompany}) was updated.`, "lead");
        toast.success("Lead updated", trimmedName);
      } else {
        addActivity("New lead added", `${trimmedName} from ${trimmedCompany} was added to your contacts.`, "lead");
        toast.success("Lead added", trimmedName);
      }
      setShowForm(false);
    } catch (error) {
      toast.error("Could not save lead", error instanceof Error ? error.message : "Please try again.");
    } finally { setSaving(false); }
  }

  async function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", "Please upload a CSV file under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const existing = new Set(safeLeads.map((l) => l.email.toLowerCase()));
      const result = parseLeadsCsv(text, existing);

      if (result.leads.length > 0) {
        let imported = 0;
        let duplicates = result.duplicates;
        let failed = 0;
        for (const lead of result.leads) {
          const response = await fetch("/api/leads", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: lead.name, email: lead.email, company: lead.company || "Unknown",
              jobTitle: lead.jobTitle || "", phone: lead.phone || "", website: lead.website || "",
              status: lead.status || "new", tags: lead.tags || [], notes: lead.notes || "",
            }),
          });
          if (response.ok) imported += 1;
          else if (response.status === 409) duplicates += 1;
          else failed += 1;
        }
        await refreshLeads();
        if (imported > 0) addActivity("CSV leads imported", `Imported ${imported} lead(s).`, "lead");
        if (failed > 0) toast.error("Some leads were not imported", `${failed} row(s) failed.`);
        if (imported > 0) toast.success(`Imported ${imported} leads`, `${duplicates} duplicates and ${result.invalidRows} invalid rows skipped.`);
      } else {
        toast.error(
          "No leads imported",
          result.errors[0] || "All rows were duplicates or invalid."
        );
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleExportCsv() {
    if (safeLeads.length === 0) {
      toast.info("Nothing to export", "Add some leads first.");
      return;
    }
    downloadFile(leadsToCsv(safeLeads), "ColdMail-Leads.csv", "text/csv;charset=utf-8");
    toast.success("CSV exported", `${safeLeads.length} lead(s) downloaded.`);
  }

  async function handleDeleteConfirm() {
    if (!leadToDelete) return;
    try {
      const response = await fetch(`/api/leads/${encodeURIComponent(String(leadToDelete.id))}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await apiError(response, "Could not delete this lead."));
      if (leadToDelete.activityId) deleteActivity(leadToDelete.activityId);
      addActivity("Lead deleted", `${leadToDelete.name} was removed.`, "lead");
      toast.success("Lead deleted", leadToDelete.name);
      setLeadToDelete(null);
      await refreshLeads();
    } catch (error) {
      toast.error("Could not delete lead", error instanceof Error ? error.message : "Please try again.");
    }
  }

  const filteredLeads = useMemo(() => {
    const q = search.toLowerCase();
    const filtered = safeLeads.filter((lead) => {
      const matchesStatus =
        statusFilter === "all" || (lead.status || "new") === statusFilter;
      const matchesSearch = `${lead.name} ${lead.email} ${lead.company} ${(lead.tags || []).join(" ")} ${lead.jobTitle || ""}`
        .toLowerCase()
        .includes(q);
      return matchesStatus && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "company") return a.company.localeCompare(b.company);
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return sortBy === "oldest" ? timeA - timeB : timeB - timeA;
    });
  }, [safeLeads, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <AppShell
      title="Leads"
      breadcrumb="Workspace / Leads"
      description="Manage, filter, import, and export your contacts."
      actions={
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleCsvFile}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} /> Import CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={safeLeads.length === 0}
          >
            <Download size={14} /> Export CSV
          </Button>
          <Button size="sm" onClick={openAddModal}>
            <Plus size={15} /> Add lead
          </Button>
        </div>
      }
    >
      {loading ? (
        <Card className="p-8 text-center text-sm text-[#66786E]">Loading leads…</Card>
      ) : (
      <>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total leads" value={safeLeads.length} note="Saved contacts" icon={Users} />
        <StatCard
          title="Qualified / Replied"
          value={
            safeLeads.filter(
              (l) => l.status === "qualified" || l.status === "replied"
            ).length
          }
          note="High-intent prospects"
          icon={Users}
        />
        <StatCard
          title="Suppressed"
          value={
            safeLeads.filter(
              (l) => l.status === "unsubscribed" || l.status === "bounced"
            ).length
          }
          note="Excluded from outreach"
          icon={Users}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[#EEF3EF] p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-bold text-[#14241E]">All leads</h2>
            <p className="mt-0.5 text-xs text-[#7D8E84]">
              {filteredLeads.length} matching contact{filteredLeads.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search leads or tags..."
                className="w-full rounded-lg border border-[#DCE5DE] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#62B98B] sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#DCE5DE] bg-white px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
            >
              <option value="all">All statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="replied">Replied</option>
              <option value="qualified">Qualified</option>
              <option value="unsubscribed">Unsubscribed</option>
              <option value="bounced">Bounced</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "newest" | "oldest" | "name" | "company")
              }
              className="rounded-lg border border-[#DCE5DE] bg-white px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name (A–Z)</option>
              <option value="company">Company (A–Z)</option>
            </select>
          </div>
        </div>

        {paginatedLeads.length === 0 ? (
          <EmptyState
            icon={Users}
            title={search || statusFilter !== "all" ? "No leads found" : "No leads yet"}
            description={
              search || statusFilter !== "all"
                ? "Try adjusting your search or filter."
                : "Add a lead manually or import a CSV with name, email, and company columns."
            }
            action={
              !search &&
              statusFilter === "all" && (
                <Button onClick={openAddModal} size="sm">
                  <Plus size={15} /> Add your first lead
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAFCFA] text-xs text-[#66786E]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Contact</th>
                    <th className="px-5 py-3.5 font-semibold">Company</th>
                    <th className="px-5 py-3.5 font-semibold">Tags</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Added</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF]">
                  {paginatedLeads.map((lead) => (
                    <tr key={String(lead.id)} className="transition hover:bg-[#FAFCFA]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#14241E]">{lead.name}</p>
                        <p className="text-xs text-[#66786E]">{lead.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-[#14241E]">{lead.company}</p>
                        {lead.jobTitle && (
                          <p className="text-xs text-[#7D8E84]">{lead.jobTitle}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {(lead.tags || []).slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="neutral">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={getStatusBadgeVariant(lead.status || "new")}>
                          <span className="capitalize">{lead.status || "new"}</span>
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#7D8E84]">
                        {formatDate(lead.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            aria-label={`Edit ${lead.name}`}
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-[#EAF5ED] hover:text-[#245B3D]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setLeadToDelete(lead)}
                            aria-label={`Delete ${lead.name}`}
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#EEF3EF] px-5 py-3 text-xs text-[#66786E]">
                <span>
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft size={14} /> Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next <ChevronRight size={14} />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      </>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editingLead ? "Edit lead" : "Add new lead"}
        description="Enter your contact details."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Full name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Job title</label>
              <input
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="VP Sales"
                className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Email address *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Company *</label>
              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Acme Inc."
                className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LeadStatus)}
                className="w-full rounded-lg border border-[#DCE5DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="replied">Replied</option>
                <option value="qualified">Qualified</option>
                <option value="unsubscribed">Unsubscribed</option>
                <option value="bounced">Bounced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Tags (comma separated)
            </label>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="saas, founder, q1"
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Verified personalization details or outreach notes..."
              rows={3}
              className="w-full resize-none rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editingLead ? "Save changes" : "Save lead"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(leadToDelete)}
        onClose={() => setLeadToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete lead?"
        description={
          leadToDelete
            ? `Are you sure you want to delete ${leadToDelete.name}? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete lead"
      />
    </AppShell>
  );
}
