"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Mail,
  Clock,
  Save,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/LoadingState";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { addActivity } from "@/app/lib/activity";
import { createId } from "@/lib/utils";
import type { EmailSequence, EntityId, SequenceStatus, SequenceStep } from "@/lib/types";

const EMPTY_SEQUENCES: EmailSequence[] = [];

function SequenceEditorContent() {
  const toast = useToast();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const targetId = decodeURIComponent(params.id || "");

  const [sequences, setSequences] = useLocalStorageValue<EmailSequence[]>(
    STORAGE_KEYS.sequences,
    EMPTY_SEQUENCES
  );
  const safeSequences = Array.isArray(sequences) ? sequences : EMPTY_SEQUENCES;

  const sequence = safeSequences.find((item) => String(item.id) === targetId);
  const steps: SequenceStep[] =
    sequence?.emailSteps && sequence.emailSteps.length > 0
      ? sequence.emailSteps
      : sequence
      ? [{ id: `${sequence.id}-step-1`, subject: "Introduction", content: "", delay: 0 }]
      : [];

  function persist(next: EmailSequence) {
    setSequences((prev) =>
      (Array.isArray(prev) ? prev : []).map((item) =>
        String(item.id) === String(next.id)
          ? {
              ...next,
              steps: next.emailSteps?.length || 0,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
  }

  function addStep() {
    if (!sequence) return;
    const newStep: SequenceStep = {
      id: createId(),
      subject: `Follow-up ${steps.length}`,
      content: "",
      delay: 2,
    };
    persist({ ...sequence, emailSteps: [...steps, newStep] });
    toast.success("Step added");
  }

  function updateStep(
    id: EntityId,
    field: keyof SequenceStep,
    value: string | number
  ) {
    if (!sequence) return;
    persist({
      ...sequence,
      emailSteps: steps.map((step) =>
        String(step.id) === String(id) ? { ...step, [field]: value } : step
      ),
    });
  }

  function moveStep(index: number, direction: -1 | 1) {
    if (!sequence) return;
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    persist({ ...sequence, emailSteps: copy });
  }

  function deleteStep(id: EntityId) {
    if (!sequence) return;
    if (steps.length <= 1) {
      toast.error("Cannot delete", "A sequence must have at least one email step.");
      return;
    }
    persist({
      ...sequence,
      emailSteps: steps.filter((step) => String(step.id) !== String(id)),
    });
    toast.success("Step removed");
  }

  function updateStatus(status: SequenceStatus) {
    if (!sequence) return;
    if (status === "Active") {
      const hasIncompleteStep = steps.some(
        (step) => !step.subject.trim() || !step.content.trim()
      );
      if (hasIncompleteStep) {
        toast.error(
          "Cannot activate sequence",
          "Every step must have a subject and message before activating."
        );
        return;
      }
    }
    persist({ ...sequence, status, emailSteps: steps });
    addActivity(
      "Sequence status updated",
      `"${sequence.name}" status changed to ${status}.`,
      "sequence"
    );
    toast.success("Status updated", status);
  }

  if (!sequence) {
    return (
      <AppShell title="Sequence not found" breadcrumb="Workspace / Sequences">
        <Card className="p-8 text-center">
          <h2 className="text-lg font-bold text-[#14241E]">
            Sequence not found
          </h2>
          <p className="mt-2 text-sm text-[#66786E]">
            This sequence may have been deleted.
          </p>
          <Link href="/sequences" className="mt-5 inline-block">
            <Button variant="secondary">
              <ArrowLeft size={15} /> Back to sequences
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={sequence.name}
      breadcrumb="Workspace / Sequences / Editor"
      actions={
        <div className="flex items-center gap-2">
          <Badge variant={getStatusBadgeVariant(sequence.status)}>
            {sequence.status}
          </Badge>
          <Button size="sm" onClick={() => router.push("/sequences")}>
            <Save size={14} /> Done
          </Button>
        </div>
      }
    >
      <Card className="mb-6 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#14241E]">Sequence overview</h2>
            <p className="mt-1 text-sm text-[#66786E]">
              {sequence.description || "No description provided."}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#7D8E84]">
              Sequence status
            </label>
            <select
              value={sequence.status}
              onChange={(e) => updateStatus(e.target.value as SequenceStatus)}
              className="rounded-lg border border-[#DCE5DE] bg-white px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
            >
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </Card>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#14241E]">Email steps</h2>
          <p className="mt-0.5 text-xs text-[#7D8E84]">
            Build and reorder your outreach and follow-up messages.
          </p>
        </div>
        <Button size="sm" onClick={addStep}>
          <Plus size={15} /> Add step
        </Button>
      </div>

      <div className="space-y-4">
        {steps.map((step, index) => (
          <Card key={String(step.id)} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#EEF3EF] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
                  <Mail size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#14241E]">
                    Step {index + 1}
                  </h3>
                  <p className="text-xs text-[#7D8E84]">
                    {index === 0 ? "Initial email" : "Follow-up email"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveStep(index, -1)}
                  disabled={index === 0}
                  aria-label="Move step up"
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-[#EAF5ED] hover:text-[#245B3D] disabled:opacity-30"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => moveStep(index, 1)}
                  disabled={index === steps.length - 1}
                  aria-label="Move step down"
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-[#EAF5ED] hover:text-[#245B3D] disabled:opacity-30"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => deleteStep(step.id)}
                  aria-label={`Delete step ${index + 1}`}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <div className="space-y-4 p-5">
              {index > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#E5ECE6] bg-[#FAFCFA] p-3.5">
                  <Clock size={18} className="text-[#32724C]" />
                  <div className="flex-1 min-w-[160px]">
                    <p className="text-xs font-semibold text-[#14241E]">
                      Wait before this email
                    </p>
                    <p className="text-xs text-[#7D8E84]">
                      Delay after the previous step
                    </p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={step.delay || 1}
                    onChange={(e) =>
                      updateStep(
                        step.id,
                        "delay",
                        Math.max(1, Math.min(90, Number(e.target.value) || 1))
                      )
                    }
                    className="w-20 rounded-lg border border-[#DCE5DE] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#62B98B]"
                  />
                  <span className="text-xs text-[#66786E]">days</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Email subject
                </label>
                <input
                  value={step.subject}
                  onChange={(e) =>
                    updateStep(step.id, "subject", e.target.value)
                  }
                  placeholder="Enter email subject..."
                  className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Email message
                </label>
                <textarea
                  value={step.content}
                  onChange={(e) =>
                    updateStep(step.id, "content", e.target.value)
                  }
                  placeholder="Write your email message here..."
                  rows={6}
                  className="w-full resize-y rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
                />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-[#D4E8DA] bg-[#EAF5ED] p-4">
        <div className="flex items-start gap-3">
          <Clock size={18} className="mt-0.5 shrink-0 text-[#245B3D]" />
          <div>
            <h3 className="text-sm font-semibold text-[#173D30]">
              Sequence timing &amp; safety
            </h3>
            <p className="mt-1 text-xs text-[#466353]">
              Each follow-up delay is measured from the previous email step.
              Automated sending stays disabled until you configure an email
              provider and explicitly activate sending.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function SequenceEditorPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Sequence Editor" breadcrumb="Workspace / Sequences">
          <LoadingState label="Loading sequence..." />
        </AppShell>
      }
    >
      <SequenceEditorContent />
    </Suspense>
  );
}
