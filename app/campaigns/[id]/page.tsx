
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Megaphone,
  Calendar,
  Users,
  Mail,
} from "lucide-react";

type Campaign = {
  id: number;
  name: string;
  description: string;
  status: "Draft" | "Active" | "Completed";
  createdAt: string;
};

function CampaignDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("coldmail-campaigns");

    if (stored) {
      try {
        const campaigns: Campaign[] = JSON.parse(stored);

        const selectedCampaign = campaigns.find(
          (item) => item.id === Number(params.id)
        );

        setCampaign(selectedCampaign || null);
      } catch {
        setCampaign(null);
      }
    }

    setIsLoaded(true);
  }, [params.id]);

  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-[#071A14] text-white flex items-center justify-center">
        Loading campaign...
      </main>
    );
  }

  if (!campaign) {
    return (
      <main className="min-h-screen bg-[#071A14] text-white p-6 md:p-10">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => router.push("/campaigns")}
            className="flex items-center gap-2 text-[#9AB7A8] hover:text-white mb-8"
          >
            <ArrowLeft size={17} />
            Back to Campaigns
          </button>

          <h1 className="text-2xl font-bold">Campaign not found</h1>
          <p className="text-[#9AB7A8] mt-2">
            This campaign may have been deleted.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#071A14] text-white p-6 md:p-10">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => router.push("/campaigns")}
          className="flex items-center gap-2 text-sm text-[#9AB7A8] hover:text-white mb-8"
        >
          <ArrowLeft size={17} />
          Back to Campaigns
        </button>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-[#193A29] rounded-xl text-[#B8F28B]">
              <Megaphone size={25} />
            </div>
            <span className="text-sm text-[#B8F28B]">
              Campaign Details
            </span>
          </div>

          <h1 className="text-3xl font-bold">{campaign.name}</h1>

          <p className="text-[#9AB7A8] mt-3">
            {campaign.description || "No description provided."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
            <Calendar className="text-[#B8F28B] mb-4" />
            <p className="font-semibold">{campaign.createdAt}</p>
            <p className="text-sm text-[#9AB7A8] mt-1">Created on</p>
          </div>

          <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
            <Megaphone className="text-[#B8F28B] mb-4" />
            <p className="font-semibold">{campaign.status}</p>
            <p className="text-sm text-[#9AB7A8] mt-1">Campaign status</p>
          </div>

          <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-5">
            <Users className="text-[#B8F28B] mb-4" />
            <p className="font-semibold">0</p>
            <p className="text-sm text-[#9AB7A8] mt-1">Selected leads</p>
          </div>
        </div>

        <div className="bg-[#10271E] border border-[#234333] rounded-2xl p-6">
          <h2 className="text-xl font-semibold mb-2">
            Campaign Workspace
          </h2>

          <p className="text-sm text-[#9AB7A8] mb-6">
            Organize leads and email drafts for this campaign.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#0B2017] border border-[#234333] rounded-xl p-5">
              <Users className="text-[#B8F28B] mb-3" size={22} />
              <h3 className="font-semibold">Manage Leads</h3>
              <p className="text-sm text-[#9AB7A8] mt-2">
                Select leads for this campaign.
              </p>
              <button
                onClick={() => router.push("/leads")}
                className="mt-4 text-sm text-[#B8F28B] font-semibold hover:underline"
              >
                Open Leads →
              </button>
            </div>

            <div className="bg-[#0B2017] border border-[#234333] rounded-xl p-5">
              <Mail className="text-[#B8F28B] mb-3" size={22} />
              <h3 className="font-semibold">Email Drafts</h3>
              <p className="text-sm text-[#9AB7A8] mt-2">
                Create and manage outreach emails.
              </p>
              <button
                onClick={() => router.push("/writer")}
                className="mt-4 text-sm text-[#B8F28B] font-semibold hover:underline"
              >
                Open Email Writer →
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CampaignDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#071A14] text-white flex items-center justify-center">
          Loading campaign...
        </main>
      }
    >
      <CampaignDetailsContent />
    </Suspense>
  );
}
