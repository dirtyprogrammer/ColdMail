"use client";

import { useState } from "react";
import Link from "next/link";
import {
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
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, readStorage, writeStorage } from "@/lib/storage";
import { createId, isValidEmail } from "@/lib/utils";
import type { SupportRequest } from "@/lib/types";

const FAQS = [
  {
    question: "How do I add a new lead?",
    answer:
      "Open Leads, click Add lead, enter the prospect's name, email, and company, then save.",
  },
  {
    question: "How does the AI Email Writer work?",
    answer:
      "Provide recipient and company details, describe your offer and context, choose tone and length, and generate 3 draft variations to edit and save.",
  },
  {
    question: "How do I create an email campaign?",
    answer:
      "Open Campaigns and click Create campaign. Give it a name and description, then manage its status and workspace from the details page.",
  },
  {
    question: "What are email sequences?",
    answer:
      "Sequences let you organize multiple email steps, configure delays between follow-ups, and reorder messages.",
  },
  {
    question: "Where is my data stored?",
    answer:
      "During early development, data is stored in your browser's localStorage. Supabase PostgreSQL sync and authentication are planned next.",
  },
  {
    question: "Does ColdMail automatically send emails?",
    answer:
      "Not yet. Automated sending remains disabled until official OAuth email accounts and safety controls are configured.",
  },
];

const GUIDES = [
  {
    title: "Manage Your Leads",
    description: "Add, edit, search, and organize prospects.",
    icon: Users,
    href: "/leads",
  },
  {
    title: "Write with AI",
    description: "Create, edit, and save outreach email drafts.",
    icon: Mail,
    href: "/writer",
  },
  {
    title: "Create Campaigns",
    description: "Organize your outreach campaigns.",
    icon: Megaphone,
    href: "/campaigns",
  },
  {
    title: "Build Sequences",
    description: "Plan multi-step introduction and follow-up emails.",
    icon: CalendarClock,
    href: "/sequences",
  },
];

export default function SupportPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const filteredFaqs = FAQS.filter(
    (faq) =>
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      faq.answer.toLowerCase().includes(search.toLowerCase())
  );

  function submitSupportRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !isValidEmail(email) || !message.trim()) {
      toast.error("Invalid input", "Please complete all fields with a valid email.");
      return;
    }

    const existing = readStorage<SupportRequest[]>(STORAGE_KEYS.supportRequests, []);
    const request: SupportRequest = {
      id: createId(),
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
      status: "Pending",
    };

    writeStorage(STORAGE_KEYS.supportRequests, [request, ...(Array.isArray(existing) ? existing : [])]);
    setName("");
    setEmail("");
    setMessage("");
    toast.success("Request saved locally", "Backend ticket sync arrives with database integration.");
  }

  return (
    <AppShell
      title="Help & Support"
      breadcrumb="Workspace / Support"
      description="Find answers, learn how to use ColdMail, and reach out for help."
    >
      <div className="max-w-5xl space-y-8">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help articles & FAQs..."
            className="w-full rounded-xl border border-[#DCE5DE] bg-white py-3.5 pl-11 pr-4 text-sm outline-none focus:border-[#62B98B]"
          />
        </div>

        <section>
          <div className="mb-4 flex items-center gap-2">
            <BookOpen size={18} className="text-[#32724C]" />
            <h2 className="text-base font-bold text-[#14241E]">
              Getting Started
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {GUIDES.map((guide) => {
              const Icon = guide.icon;
              return (
                <Link
                  key={guide.href}
                  href={guide.href}
                  className="group rounded-2xl border border-[#E5ECE6] bg-white p-5 transition hover:border-[#8FC7A3] hover:shadow-sm"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
                      <Icon size={19} />
                    </div>
                    <ArrowRight
                      size={16}
                      className="text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-[#32724C]"
                    />
                  </div>
                  <h3 className="text-sm font-semibold text-[#14241E]">
                    {guide.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#66786E]">
                    {guide.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center gap-2">
            <CircleHelp size={18} className="text-[#32724C]" />
            <h2 className="text-base font-bold text-[#14241E]">
              Frequently Asked Questions
            </h2>
          </div>
          <Card className="divide-y divide-[#EEF3EF] overflow-hidden">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq) => {
                const index = FAQS.indexOf(faq);
                const isOpen = openFaq === index;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#FAFCFA]"
                    >
                      <span className="text-sm font-semibold text-[#14241E]">
                        {faq.question}
                      </span>
                      <ChevronDown
                        size={17}
                        className={`shrink-0 text-gray-400 transition ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="px-5 pb-4 text-sm leading-relaxed text-[#66786E]">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="p-6 text-sm text-[#7D8E84]">
                No matching questions found.
              </p>
            )}
          </Card>
        </section>

        <Card className="p-6">
          <div className="mb-1 flex items-center gap-2">
            <MessageCircle size={19} className="text-[#32724C]" />
            <h2 className="text-base font-bold text-[#14241E]">
              Contact Support
            </h2>
          </div>
          <p className="mb-5 text-xs text-[#7D8E84]">
            Submit a support request about your ColdMail workspace (stored
            locally until backend sync is enabled).
          </p>

          <form onSubmit={submitSupportRequest} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Your name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Email address *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                How can we help? *
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your issue or question..."
                className="w-full resize-none rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
            <Button type="submit">
              <Send size={15} /> Submit Request
            </Button>
          </form>
        </Card>

        <p className="text-center text-xs text-[#8B9C92]">
          ColdMail Help Center · We&apos;re here to help you.
        </p>
      </div>
    </AppShell>
  );
}
