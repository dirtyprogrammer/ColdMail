
"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Plus,
  Search,
  ArrowLeft,
  Trash2,
  X,
} from "lucide-react";

import {
  addActivity,
  deleteActivity,
  cleanupOldLeadActivities,
} from "../lib/activity";

type Lead = {
  id: number;
  name: string;
  email: string;
  company: string;
  activityId?: number;
};

export default function LeadsPage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");

  // Load leads from localStorage
  useEffect(() => {
    cleanupOldLeadActivities();
    const savedLeads = localStorage.getItem("coldmail-leads");

    if (savedLeads) {
      try {
        setLeads(JSON.parse(savedLeads));
      } catch (error) {
        console.error("Could not load leads:", error);
      }
    }

    setIsLoaded(true);
  }, []);

  // Save leads whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("coldmail-leads", JSON.stringify(leads));
    }
  }, [leads, isLoaded]);

  // Add a new lead
  function addLead(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const activityId = addActivity(
      "New lead added",
      `${name} from ${company} was added to your contacts.`,
      "lead"
    );

    const newLead: Lead = {
      id: Date.now(),
      name,
      email,
      company,
      activityId,
    };

    setLeads((previous) => [...previous, newLead]);

    setName("");
    setEmail("");
    setCompany("");
    setShowForm(false);
  }

  // Delete lead and its associated notification
  function deleteLead(id: number) {
    const lead = leads.find((item) => item.id === id);

    if (!lead) return;

    if (
      !window.confirm(`Are you sure you want to delete ${lead.name}?`)
    ) {
      return;
    }

    setLeads((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (lead.activityId) {
      deleteActivity(lead.activityId);
    }
  }

  const filteredLeads = leads.filter((lead) =>
    `${lead.name} ${lead.email} ${lead.company}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#193629]">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Back to dashboard"
          >
            <ArrowLeft size={19} />
          </a>

          <div>
            <h1 className="text-xl font-bold">Leads</h1>
            <p className="text-xs text-gray-500 mt-1">
              Manage your contacts and prospects.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="bg-[#173D30] hover:bg-[#245B3D] text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <Plus size={17} />
          Add lead
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-9">
        {/* Summary */}
        <div className="bg-white border border-[#E8EEE9] rounded-xl p-5 mb-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EAF5ED] text-[#32724C] flex items-center justify-center">
            <Users size={23} />
          </div>

          <div>
            <p className="text-sm text-gray-500">Total leads</p>
            <h2 className="text-2xl font-bold">{leads.length}</h2>
          </div>
        </div>

        {/* Leads table */}
        <section className="bg-white border border-[#E8EEE9] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
            <div>
              <h2 className="font-bold">All leads</h2>
              <p className="text-xs text-gray-400 mt-1">
                Your saved contacts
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
                placeholder="Search leads..."
                className="w-full sm:w-64 border border-gray-200 rounded-lg pl-10 pr-3 py-2 text-sm outline-none focus:border-[#75C795]"
              />
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF5ED] text-[#32724C] flex items-center justify-center mb-4">
                <Users size={24} />
              </div>

              <h3 className="font-semibold text-sm">
                {search ? "No leads found" : "No leads yet"}
              </h3>

              <p className="text-xs text-gray-400 mt-2">
                {search
                  ? "Try another search term."
                  : "Add your first lead to get started."}
              </p>

              {!search && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-5 text-sm text-[#32724C] font-semibold"
                >
                  + Add your first lead
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAFCFA] text-gray-500 text-xs">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Name</th>
                    <th className="px-5 py-4 font-semibold">Email</th>
                    <th className="px-5 py-4 font-semibold">Company</th>
                    <th className="px-5 py-4 font-semibold text-right">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLeads.map((lead) => (
                    <tr key={lead.id} className="border-t border-gray-100">
                      <td className="px-5 py-4 font-semibold">
                        {lead.name}
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {lead.email}
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {lead.company}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => deleteLead(lead.id)}
                          className="text-gray-400 hover:text-red-500 p-2"
                          title="Delete lead"
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Add lead modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg font-bold">Add new lead</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Enter your contact details.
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

            <form onSubmit={addLead} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Full name
                </label>

                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Email address
                </label>

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Company
                </label>

                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company name"
                  className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#173D30] hover:bg-[#245B3D] text-white py-3 rounded-lg text-sm font-semibold"
              >
                Save lead
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
