"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Trash2,
  Mail,
  Clock,
  Layers,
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
import { createId, formatDate } from "@/lib/utils";
import type { EmailSequence } from "@/lib/types";

const EMPTY_SEQUENCES: EmailSequence[] = [];

export default function SequencesPage() {
  const toast = useToast();
  const [sequences, setSequences] = useLocalStorageValue<EmailSequence[]>(
    STORAGE_KEYS.sequences,
    EMPTY_SEQUENCES
  );
  const safeSequences = Array.isArray(sequences) ? sequences : EMPTY_SEQUENCES;

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [sequenceToDelete, setSequenceToDelete] = useState<EmailSequence | null>(
    null
  );

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Name required", "Please enter a sequence name.");
      return;
    }

    const now = new Date().toISOString();
    const newSequence: EmailSequence = {
      id: createId(),
      name: trimmedName,
      description: description.trim(),
      status: "Draft",
      steps: 1,
      emailSteps: [
        {
          id: createId(),
          subject: "Introduction",
          content: "",
          delay: 0,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setSequences((prev) => [newSequence, ...(Array.isArray(prev) ? prev : [])]);
    addActivity(
      "New sequence created",
      `${newSequence.name} was added to your sequences.`,
      "sequence"
    );
    toast.success("Sequence created", newSequence.name);

    setName("");
    setDescription("");
    setShowForm(false);
  }

  function handleDeleteConfirm() {
    if (!sequenceToDelete) return;
    setSequences((prev) =>
      (Array.isArray(prev) ? prev : []).filter(
        (item) => String(item.id) !== String(sequenceToDelete.id)
      )
    );
    addActivity(
      "Sequence deleted",
      `${sequenceToDelete.name} was removed.`,
      "sequence"
    );
    toast.success("Sequence deleted", sequenceToDelete.name);
    setSequenceToDelete(null);
  }

  const filteredSequences = safeSequences.filter((sequence) =>
    `${sequence.name} ${sequence.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = safeSequences.filter(
    (s) => s.status.toLowerCase() === "active"
  ).length;
  const draftCount = safeSequences.filter(
    (s) => s.status.toLowerCase() === "draft"
  ).length;

  return (
    <AppShell
      title="Email Sequences"
      breadcrumb="Workspace / Sequences"
      description="Build and organize multi-step follow-up email sequences."
      actions={
        <Button onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Create sequence
        </Button>
      }
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total sequences"
          value={safeSequences.length}
          icon={Layers}
        />
        <StatCard
          title="Active sequences"
          value={activeCount}
          icon={Mail}
        />
        <StatCard
          title="Draft sequences"
          value={draftCount}
          icon={Clock}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EEF3EF] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#14241E]">All sequences</h2>
            <p className="mt-0.5 text-xs text-[#7D8E84]">
              Manage your email follow-up workflows.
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
              placeholder="Search sequences..."
              className="w-full rounded-lg border border-[#DCE5DE] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#62B98B] sm:w-64"
            />
          </div>
        </div>

        {filteredSequences.length === 0 ? (
          <EmptyState
            icon={Mail}
            title={search ? "No sequences found" : "No sequences yet"}
            description={
              search
                ? "Try another search term."
                : "Create your first email sequence to plan follow-ups."
            }
            action={
              !search && (
                <Button size="sm" onClick={() => setShowForm(true)}>
                  <Plus size={15} /> Create sequence
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-[#EEF3EF]">
            {filteredSequences.map((sequence) => (
              <div
                key={String(sequence.id)}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FAFCFA] sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
                    <Mail size={19} />
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/sequences/${encodeURIComponent(String(sequence.id))}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14241E] transition hover:text-[#245B3D]"
                    >
                      <span className="truncate">{sequence.name}</span>
                      <ArrowUpRight size={14} className="shrink-0 text-gray-400" />
                    </Link>
                    <p className="mt-1 text-xs text-[#66786E]">
                      {sequence.description || "No description"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#8B9C92]">
                      <span>
                        {sequence.emailSteps?.length ?? sequence.steps} email step(s)
                      </span>
                      <span>Created {formatDate(sequence.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:justify-end">
                  <Badge variant={getStatusBadgeVariant(sequence.status)}>
                    {sequence.status}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => setSequenceToDelete(sequence)}
                    aria-label={`Delete ${sequence.name}`}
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
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Create sequence"
        description="Give your sequence a name and description."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Sequence name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. New customer outreach"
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
              placeholder="Describe the purpose of this sequence..."
              rows={3}
              className="w-full resize-none rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit">Create sequence</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(sequenceToDelete)}
        onClose={() => setSequenceToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete sequence?"
        description={
          sequenceToDelete
            ? `Are you sure you want to delete "${sequenceToDelete.name}"?`
            : ""
        }
        confirmLabel="Delete sequence"
      />
    </AppShell>
  );
}
