
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  X,
  Copy,
  Pencil,
  FileText,
  Check,
} from "lucide-react";

type EmailTemplate = {
  id: number;
  name: string;
  category: string;
  subject: string;
  content: string;
  createdAt: string;
};

const STORAGE_KEY = "coldmail-templates";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Cold Outreach");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        setTemplates(JSON.parse(saved));
      }
    } catch (error) {
      console.error("Could not load templates:", error);
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
    }
  }, [templates, loaded]);

  function resetForm() {
    setName("");
    setCategory("Cold Outreach");
    setSubject("");
    setContent("");
    setEditingId(null);
    setShowForm(false);
  }

  function saveTemplate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim() || !subject.trim() || !content.trim()) {
      return;
    }

    if (editingId !== null) {
      const updated = templates.map((template) =>
        template.id === editingId
          ? {
              ...template,
              name: name.trim(),
              category,
              subject: subject.trim(),
              content: content.trim(),
            }
          : template
      );

      setTemplates(updated);
    } else {
      const newTemplate: EmailTemplate = {
        id: Date.now(),
        name: name.trim(),
        category,
        subject: subject.trim(),
        content: content.trim(),
        createdAt: new Date().toLocaleDateString(),
      };

      setTemplates((previous) => [newTemplate, ...previous]);
    }

    resetForm();
  }

  function editTemplate(template: EmailTemplate) {
    setName(template.name);
    setCategory(template.category);
    setSubject(template.subject);
    setContent(template.content);
    setEditingId(template.id);
    setShowForm(true);
  }

  function deleteTemplate(id: number) {
    const template = templates.find((item) => item.id === id);

    if (!template) return;

    if (
      !window.confirm(
        `Are you sure you want to delete "${template.name}"?`
      )
    ) {
      return;
    }

    setTemplates((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  async function copyTemplate(template: EmailTemplate) {
    const text = `Subject: ${template.subject}\n\n${template.content}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(template.id);

      window.setTimeout(() => {
        setCopiedId((current) =>
          current === template.id ? null : current
        );
      }, 2000);
    } catch (error) {
      console.error("Could not copy template:", error);
      alert("Could not copy the template. Please try again.");
    }
  }

  const filteredTemplates = templates.filter((template) =>
    `${template.name} ${template.category} ${template.subject} ${template.content}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#193629]">
      <header className="bg-white border-b border-gray-100 px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Back to dashboard"
          >
            <ArrowLeft size={19} />
          </Link>

          <div>
            <h1 className="text-xl font-bold">Email Templates</h1>
            <p className="text-xs text-gray-500 mt-1">
              Create and manage reusable email templates.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="bg-[#173D30] hover:bg-[#245B3D] text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <Plus size={17} />
          New template
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-9">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-7">
          <div className="bg-white border border-[#E8EEE9] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Total templates</p>
              <FileText size={20} className="text-[#32724C]" />
            </div>
            <h2 className="text-2xl font-bold mt-3">
              {templates.length}
            </h2>
          </div>

          <div className="bg-white border border-[#E8EEE9] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Categories</p>
              <FileText size={20} className="text-[#32724C]" />
            </div>
            <h2 className="text-2xl font-bold mt-3">
              {new Set(templates.map((item) => item.category)).size}
            </h2>
          </div>
        </div>

        <section className="bg-white border border-[#E8EEE9] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
            <div>
              <h2 className="font-bold">Your templates</h2>
              <p className="text-xs text-gray-400 mt-1">
                Reuse your saved email messages whenever you need them.
              </p>
            </div>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full sm:w-64 border border-gray-200 rounded-lg pl-10 pr-3 py-2 text-sm outline-none focus:border-[#75C795]"
              />
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                <FileText size={24} />
              </div>

              <h3 className="font-semibold text-sm">
                {search ? "No templates found" : "No templates yet"}
              </h3>

              <p className="text-xs text-gray-400 mt-2">
                {search
                  ? "Try another search term."
                  : "Create your first reusable email template."}
              </p>

              {!search && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-5 text-sm text-[#32724C] font-semibold"
                >
                  + Create your first template
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredTemplates.map((template) => (
                <div
                  key={template.id}
                  className="p-5 hover:bg-[#FAFCFA] transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#EAF5ED] text-[#32724C] flex items-center justify-center shrink-0">
                        <FileText size={20} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm">
                          {template.name}
                        </h3>

                        <span className="inline-block mt-2 text-xs font-medium px-2.5 py-1 rounded-full bg-[#EAF5ED] text-[#32724C]">
                          {template.category}
                        </span>

                        <p className="text-sm font-medium mt-3">
                          Subject: {template.subject}
                        </p>

                        <p className="text-xs text-gray-500 mt-2 whitespace-pre-wrap line-clamp-3">
                          {template.content}
                        </p>

                        <p className="text-xs text-gray-400 mt-3">
                          Created {template.createdAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:shrink-0">
                      <button
                        onClick={() => copyTemplate(template)}
                        className="p-2 rounded-lg text-gray-500 hover:text-[#32724C] hover:bg-[#EAF5ED]"
                        title="Copy template"
                      >
                        {copiedId === template.id ? (
                          <Check size={17} />
                        ) : (
                          <Copy size={17} />
                        )}
                      </button>

                      <button
                        onClick={() => editTemplate(template)}
                        className="p-2 rounded-lg text-gray-500 hover:text-[#32724C] hover:bg-[#EAF5ED]"
                        title="Edit template"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => deleteTemplate(template.id)}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50"
                        title="Delete template"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl p-6 shadow-xl my-8">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg font-bold">
                  {editingId !== null ? "Edit template" : "Create template"}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Save a reusable email message.
                </p>
              </div>

              <button
                onClick={resetForm}
                className="text-gray-400 hover:text-gray-700"
                title="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveTemplate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Template name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Product introduction"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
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
                <label className="block text-sm font-medium mb-2">
                  Email subject
                </label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter email subject..."
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Email message
                </label>
                <textarea
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your reusable email message..."
                  rows={8}
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795] resize-y"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 py-3 rounded-lg text-sm font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-1 bg-[#173D30] hover:bg-[#245B3D] text-white py-3 rounded-lg text-sm font-semibold"
                >
                  {editingId !== null ? "Save changes" : "Create template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
