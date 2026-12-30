
"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  ArrowLeft,
  Copy,
  RefreshCw,
  Mail,
  WandSparkles,
  Check,
} from "lucide-react";

type EmailVariation = {
  title: string;
  email: string;
};

export default function WriterPage() {
  const [recipient, setRecipient] = useState("");
  const [company, setCompany] = useState("");
  const [product, setProduct] = useState("");
  const [purpose, setPurpose] = useState("");
  const [emailPurpose, setEmailPurpose] = useState("Cold outreach");
  const [tone, setTone] = useState("Professional");
  const [length, setLength] = useState("Medium");

  const [emails, setEmails] = useState<EmailVariation[]>([]);
  const [savedEmails, setSavedEmails] = useState<EmailVariation[]>([]);
  const [draftSearch, setDraftSearch] = useState("");
  const [draftsLoaded, setDraftsLoaded] = useState(false);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const selectedEmail = emails[selectedIndex];

  // Load saved drafts
  useEffect(() => {
    try {
      const storedEmails = localStorage.getItem("coldmail-saved-emails");

      if (storedEmails) {
        const parsedEmails = JSON.parse(storedEmails);

        if (Array.isArray(parsedEmails)) {
          setSavedEmails(parsedEmails);
        }
      }
    } catch (error) {
      console.error("Could not load saved emails:", error);
    } finally {
      setDraftsLoaded(true);
    }
  }, []);

  // Save drafts to localStorage
  useEffect(() => {
    if (!draftsLoaded) return;

    localStorage.setItem(
      "coldmail-saved-emails",
      JSON.stringify(savedEmails)
    );
  }, [savedEmails, draftsLoaded]);

  // Generate emails
  async function generateEmail() {
    if (!recipient || !company || !product || !purpose) {
      alert("Please fill in all fields first.");
      return;
    }

    setLoading(true);
    setEmails([]);

    try {
      const response = await fetch("/api/generate-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient,
          company,
          product,
          purpose,
          emailPurpose,
          tone,
          length,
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
      setSelectedIndex(0);
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Could not generate emails. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Save selected email
  function saveEmail() {
    if (!selectedEmail) return;

    const alreadySaved = savedEmails.some(
      (item) => item.email === selectedEmail.email
    );

    if (alreadySaved) {
      alert("This email is already saved.");
      return;
    }

    setSavedEmails((previous) => [
      ...previous,
      {
        title: selectedEmail.title,
        email: selectedEmail.email,
      },
    ]);

    alert("Email saved successfully!");
  }

  // Rename saved draft
  function renameDraft(index: number) {
    const currentTitle = savedEmails[index].title;

    const newTitle = window.prompt(
      "Enter a new draft name:",
      currentTitle
    );

    if (newTitle === null) return;

    const trimmedTitle = newTitle.trim();

    if (!trimmedTitle) {
      alert("Draft name cannot be empty.");
      return;
    }

    setSavedEmails((previous) =>
      previous.map((item, i) =>
        i === index
          ? { ...item, title: trimmedTitle }
          : item
      )
    );
  }

  // Export saved drafts
  function exportDrafts() {
    if (savedEmails.length === 0) {
      alert("You don't have any saved drafts to export.");
      return;
    }

    const fileContent = savedEmails
      .map(
        (item, index) =>
          `DRAFT ${index + 1}: ${item.title}\n\n${item.email}`
      )
      .join(
        "\n\n----------------------------------------\n\n"
      );

    const blob = new Blob([fileContent], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ColdMail-Saved-Drafts.txt";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Copy email
  async function copyEmail(email: string, index: number) {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedIndex(index);

      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      alert("Could not copy email. Please try again.");
    }
  }

  // Search saved drafts
  const filteredDrafts = savedEmails
    .map((item, index) => ({
      ...item,
      originalIndex: index,
    }))
    .filter((item) =>
      `${item.title} ${item.email}`
        .toLowerCase()
        .includes(draftSearch.toLowerCase())
    );

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#193629]">
      <header className="bg-white border-b border-gray-100 px-6 py-5 flex items-center gap-3">
        <a
          href="/dashboard"
          className="p-2 rounded-lg hover:bg-gray-100"
          title="Back to dashboard"
        >
          <ArrowLeft size={19} />
        </a>

        <div>
          <h1 className="text-xl font-bold">AI Email Writer</h1>
          <p className="text-xs text-gray-500 mt-1">
            Create personalized outreach emails.
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-9">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-[#32724C] text-sm font-semibold mb-3">
            <Sparkles size={17} />
            COLDMAIL AI
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            Write emails that start conversations.
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            Tell us about your prospect and what you offer. We'll help you
            prepare personalized email variations.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Email details */}
          <section className="bg-white border border-[#E8EEE9] rounded-xl p-6">
            <h3 className="font-bold mb-6 flex items-center gap-2">
              <Mail size={18} />
              Email details
            </h3>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Recipient name
                </label>

                <input
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Company name
                </label>

                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Acme Technologies"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Product or service
                </label>

                <input
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  placeholder="What are you offering?"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Email Type
                </label>

                <select
                  value={emailPurpose}
                  onChange={(e) => setEmailPurpose(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-emerald-500"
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
                <label className="block text-sm font-medium mb-2">
                  Additional context
                </label>

                <textarea
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="What do you want to communicate?"
                  rows={4}
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none resize-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Email tone
                </label>

                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                >
                  <option>Professional</option>
                  <option>Friendly</option>
                  <option>Persuasive</option>
                  <option>Casual</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Email length
                </label>

                <select
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                >
                  <option value="Short">Short (50–75 words)</option>
                  <option value="Medium">Medium (100–150 words)</option>
                  <option value="Long">Long (175–225 words)</option>
                </select>
              </div>

              <button
                onClick={generateEmail}
                disabled={loading}
                className="w-full bg-[#173D30] hover:bg-[#245B3D] disabled:opacity-60 text-white py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition"
              >
                <WandSparkles size={17} />
                {loading ? "Generating..." : "Generate 3 variations"}
              </button>
            </div>
          </section>

          {/* Email variations */}
          <section className="bg-white border border-[#E8EEE9] rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold">Email variations</h3>
                <p className="text-xs text-gray-400 mt-1">
                  Choose your favourite draft.
                </p>
              </div>

              <div className="w-10 h-10 rounded-lg bg-[#EAF5ED] text-[#32724C] flex items-center justify-center">
                <Sparkles size={20} />
              </div>
            </div>

            {emails.length > 0 ? (
              <div>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {emails.map((item, index) => (
                    <button
                      key={item.title}
                      onClick={() => setSelectedIndex(index)}
                      className={`p-3 rounded-lg text-xs font-semibold border transition ${
                        selectedIndex === index
                          ? "bg-[#EAF5ED] border-[#75C795] text-[#245B3D]"
                          : "border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      Option {index + 1}
                    </button>
                  ))}
                </div>

                <div className="mb-3">
                  <h4 className="font-semibold text-sm">
                    {selectedEmail?.title}
                  </h4>

                  <p className="text-xs text-gray-400 mt-1">
                    Variation {selectedIndex + 1} of {emails.length}
                  </p>
                </div>

                <textarea
                  value={selectedEmail?.email || ""}
                  onChange={(e) => {
                    setEmails((previous) =>
                      previous.map((item, index) =>
                        index === selectedIndex
                          ? { ...item, email: e.target.value }
                          : item
                      )
                    );
                  }}
                  rows={18}
                  className="w-full border border-gray-200 rounded-lg p-4 text-sm leading-7 outline-none focus:border-[#75C795] resize-y"
                />

                <div className="flex flex-wrap gap-3 mt-4">
                  <button
                    onClick={() =>
                      selectedEmail &&
                      copyEmail(selectedEmail.email, selectedIndex)
                    }
                    className="flex-1 bg-[#173D30] hover:bg-[#245B3D] text-white py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    {copiedIndex === selectedIndex ? (
                      <Check size={16} />
                    ) : (
                      <Copy size={16} />
                    )}

                    {copiedIndex === selectedIndex ? "Copied!" : "Copy email"}
                  </button>

                  <button
                    onClick={generateEmail}
                    disabled={loading}
                    className="px-4 border border-gray-200 hover:bg-gray-50 disabled:opacity-60 rounded-lg text-sm font-semibold flex items-center gap-2"
                  >
                    <RefreshCw size={16} />
                    Regenerate
                  </button>

                  <button
                    onClick={saveEmail}
                    className="flex-1 border border-[#75C795] text-[#245B3D] hover:bg-[#EAF5ED] py-3 rounded-lg text-sm font-semibold"
                  >
                    Save Draft
                  </button>
                </div>

                <div className="mt-4 text-xs text-gray-400 text-center">
                  Select another option above to view its email.
                </div>
              </div>
            ) : (
              <div className="min-h-[420px] rounded-xl border border-dashed border-gray-200 bg-[#FAFCFA] flex flex-col items-center justify-center text-center p-6">
                <div className="w-14 h-14 rounded-full bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                  <WandSparkles size={24} />
                </div>

                <h4 className="font-semibold text-sm">
                  Your email variations will appear here
                </h4>

                <p className="text-xs text-gray-400 mt-2 max-w-xs">
                  Complete the details and click Generate 3 variations to
                  create three different outreach drafts.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Saved Drafts */}
        <section className="mt-8 bg-white border border-[#E8EEE9] rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div className="flex-1">
              <h3 className="font-bold text-lg">Saved Drafts</h3>

              <p className="text-xs text-gray-400 mt-1">
                Your saved email drafts.
              </p>

              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search saved drafts..."
                className="mt-4 w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="bg-[#EAF5ED] text-[#32724C] px-3 py-1 rounded-full text-xs font-semibold">
                {savedEmails.length} Saved
              </span>

              <button
                onClick={exportDrafts}
                disabled={savedEmails.length === 0}
                className="px-4 py-2 rounded-lg bg-[#173D30] hover:bg-[#245B3D] disabled:opacity-40 text-white text-xs font-semibold transition"
              >
                Export Drafts
              </button>
            </div>
          </div>

          {savedEmails.length > 0 ? (
            filteredDrafts.length > 0 ? (
              <div className="space-y-3">
                {filteredDrafts.map((item) => (
                  <div
                    key={item.originalIndex}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-gray-100 rounded-lg p-4"
                  >
                    <div className="min-w-0">
                      <h4 className="font-semibold text-sm">
                        {item.title}
                      </h4>

                      <p className="text-xs text-gray-400 mt-1 truncate">
                        {item.email}
                      </p>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setEmails([
                            {
                              title: item.title,
                              email: item.email,
                            },
                          ]);
                          setSelectedIndex(0);

                          window.scrollTo({
                            top: 0,
                            behavior: "smooth",
                          });
                        }}
                        className="px-3 py-2 rounded-lg bg-[#EAF5ED] text-[#245B3D] text-xs font-semibold"
                      >
                        View
                      </button>

                      <button
                        onClick={() => renameDraft(item.originalIndex)}
                        className="px-3 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                      >
                        Rename
                      </button>

                      <button
                        onClick={() => {
                          setSavedEmails((previous) =>
                            previous.filter(
                              (_, i) => i !== item.originalIndex
                            )
                          );
                        }}
                        className="px-3 py-2 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-sm text-gray-400">
                No drafts match your search.
              </div>
            )
          ) : (
            <div className="text-center py-10 text-sm text-gray-400">
              No saved drafts yet. Generate an email and click Save Draft.
            </div>
          )}
        </section>

        <p className="text-center text-xs text-gray-400 mt-8">
          ColdMail AI · Review and personalize every email before using it.
        </p>
      </main>
    </div>
  );
}
