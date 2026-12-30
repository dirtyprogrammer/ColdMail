
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  X,
  Mail,
  Clock,
  Layers,
} from "lucide-react";

type Sequence = {
  id: number;
  name: string;
  description: string;
  status: "Draft" | "Active" | "Paused";
  steps: number;
  createdAt: string;
  emailSteps?: {
    id: number;
    subject: string;
    content: string;
    delay: number;
  }[];
};

const STORAGE_KEY = "coldmail-sequences";
const UPDATE_EVENT = "coldmail-sequences-updated";

export default function SequencesPage() {
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const loadSequences = useCallback(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed: Sequence[] = saved ? JSON.parse(saved) : [];

      setSequences(
        parsed.map((sequence) => ({
          ...sequence,
          status:
            String(sequence.status).toLowerCase() === "active"
              ? "Active"
              : String(sequence.status).toLowerCase() === "paused"
              ? "Paused"
              : "Draft",
        }))
      );
    } catch (error) {
      console.error("Could not load sequences:", error);
    }
  }, []);

  useEffect(() => {
    loadSequences();

    window.addEventListener(UPDATE_EVENT, loadSequences);
    window.addEventListener("focus", loadSequences);
    window.addEventListener("pageshow", loadSequences);

    return () => {
      window.removeEventListener(UPDATE_EVENT, loadSequences);
      window.removeEventListener("focus", loadSequences);
      window.removeEventListener("pageshow", loadSequences);
    };
  }, [loadSequences]);

  function saveSequences(updated: Sequence[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSequences(updated);
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }

  function addSequence(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const newSequence: Sequence = {
      id: Date.now(),
      name,
      description,
      status: "Draft",
      steps: 1,
      createdAt: new Date().toLocaleDateString(),
    };

    saveSequences([...sequences, newSequence]);

    setName("");
    setDescription("");
    setShowForm(false);
  }

  function deleteSequence(id: number) {
    const sequence = sequences.find((item) => item.id === id);

    if (!sequence) return;

    if (
      !window.confirm(
        `Are you sure you want to delete "${sequence.name}"?`
      )
    ) {
      return;
    }

    saveSequences(
      sequences.filter((item) => item.id !== id)
    );
  }

  const filteredSequences = sequences.filter((sequence) =>
    `${sequence.name} ${sequence.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = sequences.filter(
    (sequence) => sequence.status === "Active"
  ).length;

  const draftCount = sequences.filter(
    (sequence) => sequence.status === "Draft"
  ).length;

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#193629]">
      <header className="bg-white border-b border-gray-100 px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Back to dashboard"
          >
            <ArrowLeft size={19} />
          </Link>

          <div>
            <h1 className="text-xl font-bold">Email Sequences</h1>
            <p className="text-xs text-gray-500 mt-1">
              Build and organize your follow-up email sequences.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="bg-[#173D30] hover:bg-[#245B3D] text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <Plus size={17} />
          Create sequence
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-9">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-7">
          <div className="bg-white border border-[#E8EEE9] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Total sequences</p>
              <Layers size={20} className="text-[#32724C]" />
            </div>
            <h2 className="text-2xl font-bold mt-3">
              {sequences.length}
            </h2>
          </div>

          <div className="bg-white border border-[#E8EEE9] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Active sequences</p>
              <Mail size={20} className="text-[#32724C]" />
            </div>
            <h2 className="text-2xl font-bold mt-3">
              {activeCount}
            </h2>
          </div>

          <div className="bg-white border border-[#E8EEE9] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Draft sequences</p>
              <Clock size={20} className="text-[#32724C]" />
            </div>
            <h2 className="text-2xl font-bold mt-3">
              {draftCount}
            </h2>
          </div>
        </div>

        <section className="bg-white border border-[#E8EEE9] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
            <div>
              <h2 className="font-bold">All sequences</h2>
              <p className="text-xs text-gray-400 mt-1">
                Manage your email follow-up workflows.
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
                placeholder="Search sequences..."
                className="w-full sm:w-64 border border-gray-200 rounded-lg pl-10 pr-3 py-2 text-sm outline-none focus:border-[#75C795]"
              />
            </div>
          </div>

          {filteredSequences.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                <Mail size={24} />
              </div>

              <h3 className="font-semibold text-sm">
                {search ? "No sequences found" : "No sequences yet"}
              </h3>

              <p className="text-xs text-gray-400 mt-2">
                {search
                  ? "Try another search term."
                  : "Create your first email sequence to get started."}
              </p>

              {!search && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-5 text-sm text-[#32724C] font-semibold"
                >
                  + Create your first sequence
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredSequences.map((sequence) => (
                <div
                  key={sequence.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFCFA] transition"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-[#EAF5ED] text-[#32724C] flex items-center justify-center shrink-0">
                      <Mail size={20} />
                    </div>

                    <div>
                      <Link
                        href={`/sequences/${sequence.id}`}
                        className="font-semibold text-sm hover:text-[#32724C]"
                      >
                        {sequence.name}
                      </Link>

                      <p className="text-xs text-gray-500 mt-1">
                        {sequence.description || "No description"}
                      </p>

                      <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                        <span>
                          {sequence.steps} email step(s)
                        </span>
                        <span>Created {sequence.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:justify-end">
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-gray-100 text-gray-600">
                      {sequence.status}
                    </span>

                    <button
                      onClick={() => deleteSequence(sequence.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                      title="Delete sequence"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg font-bold">Create sequence</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Give your sequence a name and description.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-700"
                title="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={addSequence} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Sequence name
                </label>

                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. New customer outreach"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the purpose of this sequence..."
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#173D30] hover:bg-[#245B3D] text-white py-3 rounded-lg text-sm font-semibold"
              >
                Create sequence
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
