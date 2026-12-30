
"use client";
import { addActivity } from "../lib/activity";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Megaphone,
  Trash2,
  X,
  Users,
  Mail,
  Calendar,
} from "lucide-react";

type Campaign = {
  id: number;
  name: string;
  description: string;
  status: "Draft" | "Active" | "Completed";
  createdAt: string;
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("coldmail-campaigns");

    if (stored) {
      try {
        setCampaigns(JSON.parse(stored));
      } catch {
        setCampaigns([]);
      }
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("coldmail-campaigns", JSON.stringify(campaigns));
    }
  }, [campaigns, isLoaded]);

  function addCampaign() {
  if (!name.trim()) {
    alert("Please enter a campaign name.");
    return;
  }

  const newCampaign: Campaign = {
    id: Date.now(),
    name: name.trim(),
    description: description.trim(),
    status: "Draft",
    createdAt: new Date().toLocaleDateString(),
  };

  setCampaigns((previous) => [newCampaign, ...previous]);

  addActivity(
    "New campaign created",
    `${newCampaign.name} was added to your campaigns.`,
    "campaign"
  );

  setName("");
  setDescription("");
  setShowModal(false);
}

  function deleteCampaign(id: number) {
  const campaign = campaigns.find((item) => item.id === id);

  if (!campaign) return;

  if (window.confirm("Are you sure you want to delete this campaign?")) {
    setCampaigns((previous) =>
      previous.filter((item) => item.id !== id)
    );

    addActivity(
      "Campaign deleted",
      `${campaign.name} was removed from your campaigns.`,
      "campaign"
    );
  }
}

const filteredCampaigns = campaigns.filter((campaign) =>
  `${campaign.name} ${campaign.description}`
    .toLowerCase()
    .includes(search.toLowerCase())
);

  return (
    <main className="min-h-screen bg-[#071A14] text-white p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-[#9AB7A8] hover:text-white mb-8"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-[#9AB7A8] text-sm mb-2">Outreach Management</p>
            <h1 className="text-3xl font-bold">Campaigns</h1>
            <p className="text-[#9AB7A8] mt-2">
              Organize and manage your email outreach campaigns.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center justify-center gap-2 bg-[#B8F28B] text-[#10271B] px-5 py-3 rounded-xl font-semibold hover:bg-[#A5E878] transition"
          >
            <Plus size={18} />
            Create Campaign
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
            <Megaphone className="text-[#B8F28B] mb-4" />
            <p className="text-3xl font-bold">{campaigns.length}</p>
            <p className="text-sm text-[#9AB7A8] mt-1">Total Campaigns</p>
          </div>

          <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
            <Mail className="text-[#B8F28B] mb-4" />
            <p className="text-3xl font-bold">
              {campaigns.filter((c) => c.status === "Active").length}
            </p>
            <p className="text-sm text-[#9AB7A8] mt-1">Active Campaigns</p>
          </div>

          <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
            <Users className="text-[#B8F28B] mb-4" />
            <p className="text-3xl font-bold">
              {campaigns.filter((c) => c.status === "Completed").length}
            </p>
            <p className="text-sm text-[#9AB7A8] mt-1">Completed Campaigns</p>
          </div>
        </div>

        <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
            <h2 className="text-lg font-semibold">All Campaigns</h2>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AB7A8]"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="w-full sm:w-72 bg-[#071A14] border border-[#31513F] rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#B8F28B]"
              />
            </div>
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="text-center py-16">
              <Megaphone
                size={36}
                className="mx-auto text-[#658675] mb-4"
              />
              <h3 className="font-semibold text-lg">
                {search ? "No campaigns found" : "No campaigns yet"}
              </h3>
              <p className="text-sm text-[#9AB7A8] mt-2">
                {search
                  ? "Try a different search term."
                  : "Create your first campaign to get started."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCampaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0B2017] border border-[#234333] rounded-xl p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-3 rounded-xl bg-[#193A29] text-[#B8F28B]">
                      <Megaphone size={20} />
                    </div>

                    <div>
                      <Link
  href={`/campaigns/${campaign.id}`}
  className="font-semibold hover:text-[#B8F28B] transition"
>
  {campaign.name}
</Link>
                      <p className="text-sm text-[#9AB7A8] mt-1">
                        {campaign.description || "No description provided"}
                      </p>
                      <p className="text-xs text-[#789687] mt-2 flex items-center gap-1">
                        <Calendar size={13} />
                        Created {campaign.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <span className="text-xs px-3 py-1.5 rounded-full bg-[#26372C] text-[#B8F28B]">
                      {campaign.status}
                    </span>

                    <button
                      onClick={() => deleteCampaign(campaign.id)}
                      className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition"
                      title="Delete campaign"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md bg-[#10271E] border border-[#31513F] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Create Campaign</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#9AB7A8] hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-[#B7CBBE] mb-2">
                  Campaign Name *
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SaaS Startup Outreach"
                  className="w-full bg-[#071A14] border border-[#31513F] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#B8F28B]"
                />
              </div>

              <div>
                <label className="block text-sm text-[#B7CBBE] mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this campaign about?"
                  rows={3}
                  className="w-full bg-[#071A14] border border-[#31513F] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#B8F28B] resize-none"
                />
              </div>

              <button
                onClick={addCampaign}
                className="w-full bg-[#B8F28B] text-[#10271B] py-3 rounded-xl font-semibold hover:bg-[#A5E878] transition"
              >
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
