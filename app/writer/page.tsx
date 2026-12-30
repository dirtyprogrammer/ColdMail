"use client";

import { useState } from "react";
import {
  Sparkles,
  Copy,
  RefreshCw,
  Mail,
  WandSparkles,
  Check,
  Download,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, useLocalStorageValue } from "@/lib/storage";
import { addActivity } from "@/app/lib/activity";
import { createId, downloadFile } from "@/lib/utils";
import type { EmailDraft } from "@/lib/types";

const EMPTY_DRAFTS: EmailDraft[] = [];

export default function WriterPage() {
  const toast = useToast();
  const [savedEmails, setSavedEmails] = useLocalStorageValue<EmailDraft[]>(
    STORAGE_KEYS.drafts,
    EMPTY_DRAFTS
  );
  const safeSavedEmails = Array.isArray(savedEmails) ? savedEmails : EMPTY_DRAFTS;

  const [recipient, setRecipient] = useState("");
  const [company, setCompany] = useState("");
  const [product, setProduct] = useState("");
  const [purpose, setPurpose] = useState("");
  const [emailPurpose, setEmailPurpose] = useState("Cold outreach");
  const [tone, setTone] = useState("Professional");
  const [length, setLength] = useState("Medium");
  const [personalization, setPersonalization] = useState("");
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const [providerWarning, setProviderWarning] = useState<string>("");

  const [emails, setEmails] = useState<EmailDraft[]>([]);
  const [draftSearch, setDraftSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const [renameTargetIndex, setRenameTargetIndex] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTargetIndex, setDeleteTargetIndex] = useState<number | null>(null);

  const selectedEmail = emails[selectedIndex];

  async function generateEmail() {
    if (!recipient.trim() || !company.trim() || !product.trim() || !purpose.trim()) {
      toast.error("Missing details", "Please fill in all required fields first.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: recipient.trim(),
          company: company.trim(),
          product: product.trim(),
          purpose: purpose.trim(),
          emailPurpose,
          tone,
          length,
          personalization: personalization.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate emails.");
      }

      if (!Array.isArray(data.emails) || data.emails.length === 0) {
        throw new Error("No email variations were returned.");
      }

      setEmails(data.emails);
      setActiveProvider(data.provider || null);
      setProviderWarning(data.warning || "");
      setSelectedIndex(0);
      addActivity(
        "Email drafts generated",
        `Generated ${data.emails.length} ${tone.toLowerCase()} variation(s) for ${recipient.trim()}.`,
        "draft"
      );
      toast.success("Drafts generated", `${data.emails.length} variations ready to review.`);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Could not generate emails. Please try again.";
      setErrorMsg(msg);
      toast.error("Generation failed", msg);
    } finally {
      setLoading(false);
    }
  }

  function saveEmail() {
    if (!selectedEmail) return;

    const alreadySaved = safeSavedEmails.some(
      (item) => item.email === selectedEmail.email
    );

    if (alreadySaved) {
      toast.info("Already saved", "This exact draft is already in your saved list.");
      return;
    }

    const now = new Date().toISOString();
    const newDraft: EmailDraft = {
      id: createId(),
      title: selectedEmail.title,
      email: selectedEmail.email,
      recipient: recipient.trim() || undefined,
      company: company.trim() || undefined,
      tone,
      length,
      emailPurpose,
      createdAt: now,
      updatedAt: now,
    };

    setSavedEmails((prev) => [
      newDraft,
      ...(Array.isArray(prev) ? prev : []),
    ]);
    addActivity(
      "Draft saved",
      `Saved "${newDraft.title}" to your email drafts.`,
      "draft"
    );
    toast.success("Draft saved", newDraft.title);
  }

  function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (renameTargetIndex === null) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      toast.error("Name required", "Draft name cannot be empty.");
      return;
    }
    const now = new Date().toISOString();
    setSavedEmails((prev) =>
      (Array.isArray(prev) ? prev : []).map((item, i) =>
        i === renameTargetIndex
          ? { ...item, title: trimmed, updatedAt: now }
          : item
      )
    );
    toast.success("Draft renamed", trimmed);
    setRenameTargetIndex(null);
  }

  function handleDeleteConfirm() {
    if (deleteTargetIndex === null) return;
    setSavedEmails((prev) =>
      (Array.isArray(prev) ? prev : []).filter((_, i) => i !== deleteTargetIndex)
    );
    toast.success("Draft deleted");
    setDeleteTargetIndex(null);
  }

  function exportDrafts() {
    if (safeSavedEmails.length === 0) {
      toast.info("Nothing to export", "You have no saved drafts yet.");
      return;
    }

    const fileContent = safeSavedEmails
      .map(
        (item, index) => `DRAFT ${index + 1}: ${item.title}\n\n${item.email}`
      )
      .join("\n\n----------------------------------------\n\n");

    downloadFile(fileContent, "ColdMail-Saved-Drafts.txt", "text/plain;charset=utf-8");
    toast.success("Drafts exported");
  }

  async function copyEmail(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      toast.success("Copied to clipboard");
      window.setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast.error("Copy failed", "Could not copy email. Please try again.");
    }
  }

  const filteredDrafts = safeSavedEmails
    .map((item, index) => ({ ...item, originalIndex: index }))
    .filter((item) =>
      `${item.title} ${item.email}`
        .toLowerCase()
        .includes(draftSearch.toLowerCase())
    );

  return (
    <AppShell
      title="AI Email Writer"
      breadcrumb="Workspace / AI Email Writer"
    >
      <div className="mb-7">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#32724C]">
          <Sparkles size={15} />
          ColdMail AI
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-[#14241E]">
          Write emails that start conversations.
        </h2>
        <p className="mt-1.5 text-sm text-[#66786E]">
          Tell us about your prospect and what you offer. We&apos;ll help you
          prepare personalized email variations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Form */}
        <Card className="p-6">
          <h3 className="mb-5 flex items-center gap-2 font-bold text-[#14241E]">
            <Mail size={18} className="text-[#32724C]" />
            Email details
          </h3>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Recipient name *
              </label>
              <input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. Alex Morgan"
                className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Company name *
              </label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Acme Technologies"
                className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Product or service *
              </label>
              <input
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                placeholder="What are you offering?"
                className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Email type
              </label>
              <select
                value={emailPurpose}
                onChange={(e) => setEmailPurpose(e.target.value)}
                className="w-full rounded-lg border border-[#DCE5DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              >
                <option value="Cold outreach">Cold outreach</option>
                <option value="Follow-up email">Follow-up email</option>
                <option value="Partnership proposal">Partnership proposal</option>
                <option value="Product introduction">Product introduction</option>
                <option value="Meeting request">Meeting request</option>
                <option value="Networking">Networking</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Additional context *
              </label>
              <textarea
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="What do you want to communicate?"
                rows={4}
                className="w-full resize-none rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Email tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
                >
                  <option>Professional</option>
                  <option>Friendly</option>
                  <option>Persuasive</option>
                  <option>Casual</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Email length
                </label>
                <select
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
                >
                  <option value="Short">Short (50–75 words)</option>
                  <option value="Medium">Medium (100–150 words)</option>
                  <option value="Long">Long (175–225 words)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Personalization details (optional)
              </label>
              <textarea
                value={personalization}
                onChange={(e) => setPersonalization(e.target.value)}
                placeholder="Verified facts only — avoids AI fabrication."
                rows={2}
                className="w-full resize-none rounded-lg border border-[#DCE5DE] px-3 py-2 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <Button
              onClick={generateEmail}
              loading={loading}
              className="w-full"
              size="lg"
            >
              <WandSparkles size={16} />
              {loading ? "Generating..." : "Generate 3 variations"}
            </Button>
          </div>
        </Card>

        {/* Variations */}
        <Card className="p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-[#14241E]">Email variations</h3>
              <p className="mt-0.5 text-xs text-[#7D8E84]">
                Review, edit, and save your favourite draft.
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
              <Sparkles size={19} />
            </div>
          </div>

          {emails.length > 0 ? (
            <div>
              <div className="mb-4 grid grid-cols-3 gap-2">
                {emails.map((item, index) => (
                  <button
                    key={`${index}-${item.title}`}
                    type="button"
                    onClick={() => setSelectedIndex(index)}
                    className={`rounded-lg border p-2.5 text-xs font-semibold transition ${
                      selectedIndex === index
                        ? "border-[#62B98B] bg-[#EAF5ED] text-[#173D30]"
                        : "border-[#DCE5DE] text-[#66786E] hover:bg-[#F5F8F5]"
                    }`}
                  >
                    Option {index + 1}
                  </button>
                ))}
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#14241E]">
                  {selectedEmail?.title}
                </h4>
                <div className="flex items-center gap-2">
                  {activeProvider && (
                    <Badge variant={activeProvider === "gemini" ? "success" : "warning"}>
                      {activeProvider === "gemini" ? "Gemini AI" : "Mock template"}
                    </Badge>
                  )}
                  <Badge variant="mint">
                    {selectedIndex + 1} of {emails.length}
                  </Badge>
                </div>
              </div>
              {providerWarning && (
                <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {providerWarning}
                </div>
              )}

              <textarea
                value={selectedEmail?.email || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  setEmails((previous) =>
                    previous.map((item, index) =>
                      index === selectedIndex ? { ...item, email: value } : item
                    )
                  );
                }}
                rows={16}
                className="w-full resize-y rounded-lg border border-[#DCE5DE] p-4 text-sm leading-7 outline-none focus:border-[#62B98B]"
              />

              <div className="mt-4 flex flex-wrap gap-2.5">
                <Button
                  onClick={() =>
                    selectedEmail &&
                    copyEmail(selectedEmail.email, selectedIndex)
                  }
                  className="flex-1"
                >
                  {copiedIndex === selectedIndex ? (
                    <Check size={15} />
                  ) : (
                    <Copy size={15} />
                  )}
                  {copiedIndex === selectedIndex ? "Copied!" : "Copy email"}
                </Button>

                <Button
                  variant="secondary"
                  onClick={generateEmail}
                  loading={loading}
                >
                  <RefreshCw size={15} />
                  Regenerate
                </Button>

                <Button variant="mint" onClick={saveEmail} className="flex-1">
                  Save Draft
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D3E0D7] bg-[#FAFCFA] p-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5ED] text-[#32724C]">
                <WandSparkles size={24} />
              </div>
              <h4 className="text-sm font-semibold text-[#14241E]">
                Your email variations will appear here
              </h4>
              <p className="mt-2 max-w-xs text-xs text-[#7D8E84]">
                Complete the details and click Generate 3 variations to create
                three different outreach drafts.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Saved Drafts */}
      <Card className="mt-8 p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-[#14241E]">Saved Drafts</h3>
            <p className="mt-1 text-xs text-[#7D8E84]">
              Your saved email drafts.
            </p>
            <div className="relative mt-3 max-w-md">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search saved drafts..."
                className="w-full rounded-lg border border-[#DCE5DE] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="mint">{safeSavedEmails.length} Saved</Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={exportDrafts}
              disabled={safeSavedEmails.length === 0}
            >
              <Download size={14} /> Export Drafts
            </Button>
          </div>
        </div>

        {safeSavedEmails.length > 0 ? (
          filteredDrafts.length > 0 ? (
            <div className="space-y-3">
              {filteredDrafts.map((item) => (
                <div
                  key={String(item.id || item.originalIndex)}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E8EEE9] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold text-[#14241E]">
                      {item.title}
                    </h4>
                    <p className="mt-1 truncate text-xs text-[#7D8E84]">
                      {item.email}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="mint"
                      size="sm"
                      onClick={() => {
                        setEmails([item]);
                        setSelectedIndex(0);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      View
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setRenameTargetIndex(item.originalIndex);
                        setRenameValue(item.title);
                      }}
                    >
                      Rename
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => setDeleteTargetIndex(item.originalIndex)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-[#7D8E84]">
              No drafts match your search.
            </p>
          )
        ) : (
          <p className="py-10 text-center text-sm text-[#7D8E84]">
            No saved drafts yet. Generate an email and click Save Draft.
          </p>
        )}
      </Card>

      <p className="mt-8 text-center text-xs text-[#8B9C92]">
        ColdMail AI · Review and personalize every email before sending.
      </p>

      <Modal
        open={renameTargetIndex !== null}
        onClose={() => setRenameTargetIndex(null)}
        title="Rename draft"
        maxWidth="sm"
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <input
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder="Draft title"
            className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setRenameTargetIndex(null)}
            >
              Cancel
            </Button>
            <Button type="submit">Save name</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTargetIndex !== null}
        onClose={() => setDeleteTargetIndex(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete draft?"
        description="Are you sure you want to delete this saved draft?"
        confirmLabel="Delete draft"
      />
    </AppShell>
  );
}
