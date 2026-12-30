
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  BookOpen,
  Users,
  Mail,
  Megaphone,
  CalendarClock,
  ChevronDown,
  MessageCircle,
  Send,
  CircleHelp,
} from "lucide-react";

const faqs = [
  {
    question: "How do I add a new lead?",
    answer:
      "Open the Leads section, click Add Lead, enter the prospect's name, email and company, then save. Your lead will appear in your lead list.",
  },
  {
    question: "How does the AI Email Writer work?",
    answer:
      "Open AI Email Writer, provide the recipient and company details, describe your product and purpose, select a tone and generate email drafts. You can edit and save your preferred draft.",
  },
  {
    question: "How do I create an email campaign?",
    answer:
      "Open Campaigns and select Add Campaign. Enter a campaign name and description, then save it. You can open a campaign to view its details.",
  },
  {
    question: "What are email sequences?",
    answer:
      "Sequences let you organize multiple email steps, such as an introduction and follow-up messages. You can edit the subject, content and planned delay for each step.",
  },
  {
    question: "Can I reuse saved email templates?",
    answer:
      "Yes. Open Email Templates to create, edit, search and copy reusable email templates.",
  },
  {
    question: "Where can I view workspace analytics?",
    answer:
      "Open Analytics from the dashboard to see lead counts, campaign status, sequence status and other workspace summaries.",
  },
  {
    question: "Where is my data stored?",
    answer:
      "The current version stores workspace data in your browser's localStorage. It is not yet synchronized across devices or users.",
  },
  {
    question: "Does ColdMail automatically send emails?",
    answer:
      "Not yet. The current version helps you prepare and organize outreach. Actual email sending and automated follow-ups require future email-provider and backend integrations.",
  },
];

const guides = [
  {
    title: "Manage Your Leads",
    description: "Learn how to add, search and organize prospects.",
    icon: Users,
    href: "/leads",
    label: "Open Leads",
  },
  {
    title: "Write Emails",
    description: "Create, edit and save outreach email drafts.",
    icon: Mail,
    href: "/writer",
    label: "Open Email Writer",
  },
  {
    title: "Create Campaigns",
    description: "Organize your outreach campaigns.",
    icon: Megaphone,
    href: "/campaigns",
    label: "Open Campaigns",
  },
  {
    title: "Build Sequences",
    description: "Organize introduction and follow-up emails.",
    icon: CalendarClock,
    href: "/sequences",
    label: "Open Sequences",
  },
];

export default function SupportPage() {
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      faq.answer.toLowerCase().includes(search.toLowerCase())
  );

  function submitSupportRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) return;

    const requests = JSON.parse(
      localStorage.getItem("coldmail-support-requests") || "[]"
    );

    requests.unshift({
      id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
      status: "Pending",
    });

    localStorage.setItem(
      "coldmail-support-requests",
      JSON.stringify(requests)
    );

    setName("");
    setEmail("");
    setMessage("");
    setSubmitted(true);
  }

  return (
    <main className="min-h-screen bg-[#07130f] text-white px-5 py-8 md:px-10">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-8"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Header */}

        <div className="mb-10">
          <div className="flex items-center gap-2 text-emerald-400 text-sm mb-3">
            <CircleHelp size={18} />
            ColdMail Help Center
          </div>

          <h1 className="text-3xl md:text-4xl font-bold">
            How can we help you?
          </h1>

          <p className="text-gray-400 mt-3 max-w-2xl">
            Find answers, learn how to use ColdMail and get help with your
            workspace.
          </p>
        </div>

        {/* Search */}

        <div className="relative mb-10">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for help..."
            className="w-full bg-[#10221a] border border-[#294333] rounded-2xl pl-12 pr-4 py-4 text-white outline-none focus:border-emerald-400"
          />
        </div>

        {/* Getting Started */}

        <section className="mb-12">
          <div className="flex items-center gap-3 mb-5">
            <BookOpen className="text-emerald-400" size={21} />
            <h2 className="text-xl font-semibold">Getting Started</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {guides.map((guide) => {
              const Icon = guide.icon;

              return (
                <Link
                  href={guide.href}
                  key={guide.title}
                  className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-5 hover:border-emerald-500/50 transition group"
                >
                  <div className="flex items-start justify-between">
                    <div className="p-3 rounded-xl bg-emerald-500/10">
                      <Icon size={22} className="text-emerald-400" />
                    </div>
                    <span className="text-emerald-400 text-sm group-hover:translate-x-1 transition">
                      →
                    </span>
                  </div>

                  <h3 className="font-semibold mt-5">{guide.title}</h3>

                  <p className="text-sm text-gray-400 mt-2">
                    {guide.description}
                  </p>

                  <p className="text-sm text-emerald-400 mt-4">
                    {guide.label}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* FAQs */}

        <section className="mb-12">
          <div className="flex items-center gap-3 mb-5">
            <CircleHelp className="text-emerald-400" size={21} />
            <h2 className="text-xl font-semibold">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="bg-[#10221a] border border-[#203a2c] rounded-2xl overflow-hidden">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq) => {
                const index = faqs.indexOf(faq);
                const isOpen = openFaq === index;

                return (
                  <div
                    key={faq.question}
                    className="border-b border-[#203a2c] last:border-0"
                  >
                    <button
                      onClick={() =>
                        setOpenFaq(isOpen ? null : index)
                      }
                      className="w-full flex items-center justify-between gap-4 text-left p-5 hover:bg-[#142a20] transition"
                    >
                      <span className="font-medium text-sm md:text-base">
                        {faq.question}
                      </span>

                      <ChevronDown
                        size={19}
                        className={`text-gray-400 shrink-0 transition ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 text-sm text-gray-400 leading-7">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="p-6 text-gray-400 text-sm">
                No matching questions found.
              </p>
            )}
          </div>
        </section>

        {/* Contact Support */}

        <section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 md:p-8">
          <div className="flex items-center gap-3 mb-2">
            <MessageCircle size={22} className="text-emerald-400" />
            <h2 className="text-xl font-semibold">Contact Support</h2>
          </div>

          <p className="text-sm text-gray-400 mb-7">
            Submit a support request about your ColdMail workspace.
          </p>

          {submitted && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl p-4 text-sm mb-6">
              Your support request has been saved locally.
            </div>
          )}

          <form onSubmit={submitSupportRequest} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Your Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                How can we help?
              </label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe the issue or question..."
                className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 outline-none focus:border-emerald-400 resize-none"
              />
            </div>

            <button
              type="submit"
              className="flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-[#07130f] font-semibold px-6 py-3 rounded-xl transition"
            >
              <Send size={17} />
              Submit Request
            </button>
          </form>
        </section>

        <p className="text-center text-xs text-gray-500 mt-10">
          ColdMail Help Center · We're here to help you.
        </p>
      </div>
    </main>
  );
}
