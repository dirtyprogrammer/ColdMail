"use client";

import { useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  Copy,
  Pencil,
  FileText,
  Check,
  Tag,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { addActivity } from "@/app/lib/activity";
import { createId, formatDate } from "@/lib/utils";
import type { EmailTemplate, EntityId } from "@/lib/types";

const EMPTY_TEMPLATES: EmailTemplate[] = [];

export default function TemplatesPage() {
  const toast = useToast();
  const [templates, setTemplates] = useLocalStorageValue<EmailTemplate[]>(
    STORAGE_KEYS.templates,
    EMPTY_TEMPLATES
  );
  const safeTemplates = Array.isArray(templates) ? templates : EMPTY_TEMPLATES;

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<EntityId | null>(null);
  const [copiedId, setCopiedId] = useState<EntityId | null>(null);
  const [templateToDelete, setTemplateToDelete] =
    useState<EmailTemplate | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Cold Outreach");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");

  function openNewModal() {
    setName("");
    setCategory("Cold Outreach");
    setSubject("");
    setContent("");
    setEditingId(null);
    setShowForm(true);
  }

  function openEditModal(template: EmailTemplate) {
    setName(template.name);
    setCategory(template.category);
    setSubject(template.subject);
    setContent(template.content);
    setEditingId(template.id);
    setShowForm(true);
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !subject.trim() || !content.trim()) {
      toast.error("Missing fields", "Please fill in name, subject, and message.");
      return;
    }

    const now = new Date().toISOString();
    if (editingId !== null) {
      setTemplates((prev) =>
        (Array.isArray(prev) ? prev : []).map((t) =>
          String(t.id) === String(editingId)
            ? {
                ...t,
                name: name.trim(),
                category,
                subject: subject.trim(),
                content: content.trim(),
                updatedAt: now,
              }
            : t
        )
      );
      addActivity("Template updated", `Updated "${name.trim()}".`, "template");
      toast.success("Template updated", name.trim());
    } else {
      const newTemplate: EmailTemplate = {
        id: createId(),
        name: name.trim(),
        category,
        subject: subject.trim(),
        content: content.trim(),
        createdAt: now,
        updatedAt: now,
      };
      setTemplates((prev) => [newTemplate, ...(Array.isArray(prev) ? prev : [])]);
      addActivity(
        "Template created",
        `Created reusable template "${newTemplate.name}".`,
        "template"
      );
      toast.success("Template created", newTemplate.name);
    }

    setShowForm(false);
  }

  function handleDeleteConfirm() {
    if (!templateToDelete) return;
    setTemplates((prev) =>
      (Array.isArray(prev) ? prev : []).filter(
        (item) => String(item.id) !== String(templateToDelete.id)
      )
    );
    toast.success("Template deleted", templateToDelete.name);
    setTemplateToDelete(null);
  }

  async function copyTemplate(template: EmailTemplate) {
    const text = `Subject: ${template.subject}\n\n${template.content}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(template.id);
      toast.success("Template copied");
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Copy failed", "Could not copy template.");
    }
  }

  const filteredTemplates = safeTemplates.filter((template) =>
    `${template.name} ${template.category} ${template.subject} ${template.content}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <AppShell
      title="Email Templates"
      breadcrumb="Workspace / Templates"
      description="Create and manage reusable email templates."
      actions={
        <Button onClick={openNewModal}>
          <Plus size={16} />
          New template
        </Button>
      }
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total templates"
          value={safeTemplates.length}
          icon={FileText}
        />
        <StatCard
          title="Categories"
          value={new Set(safeTemplates.map((item) => item.category)).size}
          icon={Tag}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EEF3EF] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#14241E]">Your templates</h2>
            <p className="mt-0.5 text-xs text-[#7D8E84]">
              Reuse your saved email messages across campaigns.
            </p>
          </div>
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full rounded-lg border border-[#DCE5DE] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#62B98B] sm:w-64"
            />
          </div>
        </div>

        {filteredTemplates.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={search ? "No templates found" : "No templates yet"}
            description={
              search
                ? "Try another search term."
                : "Create your first reusable email template."
            }
            action={
              !search && (
                <Button size="sm" onClick={openNewModal}>
                  <Plus size={15} /> Create template
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-[#EEF3EF]">
            {filteredTemplates.map((template) => (
              <div
                key={String(template.id)}
                className="p-5 transition hover:bg-[#FAFCFA]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
                      <FileText size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#14241E]">
                          {template.name}
                        </h3>
                        <Badge variant="mint">{template.category}</Badge>
                      </div>
                      <p className="mt-2 text-sm font-medium text-[#2A4236]">
                        Subject: {template.subject}
                      </p>
                      <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-xs text-[#66786E]">
                        {template.content}
                      </p>
                      <p className="mt-2.5 text-xs text-[#8B9C92]">
                        Created {formatDate(template.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyTemplate(template)}
                      aria-label={`Copy ${template.name}`}
                      className="rounded-lg p-2 text-gray-500 hover:bg-[#EAF5ED] hover:text-[#245B3D]"
                    >
                      {String(copiedId) === String(template.id) ? (
                        <Check size={16} />
                      ) : (
                        <Copy size={16} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(template)}
                      aria-label={`Edit ${template.name}`}
                      className="rounded-lg p-2 text-gray-500 hover:bg-[#EAF5ED] hover:text-[#245B3D]"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplateToDelete(template)}
                      aria-label={`Delete ${template.name}`}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editingId !== null ? "Edit template" : "Create template"}
        description="Save a reusable email message."
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Template name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Product introduction"
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[#DCE5DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            >
              <option>Cold Outreach</option>
              <option>Follow-up</option>
              <option>Partnership</option>
              <option>Networking</option>
              <option>Meeting Request</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Email subject *
            </label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enter email subject..."
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Email message *
            </label>
            <textarea
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your reusable email message..."
              rows={7}
              className="w-full resize-y rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingId !== null ? "Save changes" : "Create template"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(templateToDelete)}
        onClose={() => setTemplateToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete template?"
        description={
          templateToDelete
            ? `Are you sure you want to delete "${templateToDelete.name}"?`
            : ""
        }
        confirmLabel="Delete template"
      />
    </AppShell>
  );
}
