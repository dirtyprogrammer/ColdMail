
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Mail,
  Clock,
  Save,
} from "lucide-react";

type SequenceStep = {
  id: number;
  subject: string;
  content: string;
  delay: number;
};

type Sequence = {
  id: number;
  name: string;
  description: string;
  status: "Draft" | "Active" | "Paused";
  steps: number;
  createdAt: string;
  emailSteps?: SequenceStep[];
};

function SequenceEditorContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [sequence, setSequence] = useState<Sequence | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load sequence
  useEffect(() => {
    try {
      const saved = localStorage.getItem("coldmail-sequences");

      if (saved) {
        const sequences: Sequence[] = JSON.parse(saved);

        const found = sequences.find(
          (item) => item.id === Number(params.id)
        );

        if (found) {
          setSequence({
            ...found,
            emailSteps:
              found.emailSteps?.length
                ? found.emailSteps
                : [
                    {
                      id: Date.now(),
                      subject: "Introduction",
                      content: "",
                      delay: 0,
                    },
                  ],
          });
        }
      }
    } catch (error) {
      console.error("Could not load sequence:", error);
    }

    setLoaded(true);
  }, [params.id]);

  // Save sequence whenever it changes
  useEffect(() => {
    if (!loaded || !sequence) return;

    try {
      const saved = localStorage.getItem("coldmail-sequences");

      const sequences: Sequence[] = saved
        ? JSON.parse(saved)
        : [];

      const updated = sequences.map((item) =>
        item.id === sequence.id
          ? {
              ...sequence,
              steps: sequence.emailSteps?.length || 0,
            }
          : item
      );

      localStorage.setItem(
        "coldmail-sequences",
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error("Could not save sequence:", error);
    }
  }, [sequence, loaded]);

  // Add email step
  function addStep() {
    if (!sequence) return;

    const newStep: SequenceStep = {
      id: Date.now(),
      subject: `Follow-up ${(sequence.emailSteps?.length || 0)}`,
      content: "",
      delay: 2,
    };

    setSequence({
      ...sequence,
      emailSteps: [...(sequence.emailSteps || []), newStep],
    });
  }

  // Update email step
  function updateStep(
    id: number,
    field: keyof SequenceStep,
    value: string | number
  ) {
    if (!sequence) return;

    setSequence({
      ...sequence,
      emailSteps: (sequence.emailSteps || []).map((step) =>
        step.id === id
          ? { ...step, [field]: value }
          : step
      ),
    });
  }

  // Delete email step
  function deleteStep(id: number) {
    if (!sequence) return;

    if ((sequence.emailSteps || []).length <= 1) {
      alert("A sequence must have at least one email step.");
      return;
    }

    setSequence({
      ...sequence,
      emailSteps: (sequence.emailSteps || []).filter(
        (step) => step.id !== id
      ),
    });
  }

  // Update status and save immediately
  function updateStatus(status: Sequence["status"]) {
    if (!sequence) return;

    const updatedSequence = {
      ...sequence,
      status,
      steps: sequence.emailSteps?.length || 0,
    };

    setSequence(updatedSequence);

    try {
      const saved = localStorage.getItem("coldmail-sequences");

      const sequences: Sequence[] = saved
        ? JSON.parse(saved)
        : [];

      const updated = sequences.map((item) =>
        item.id === updatedSequence.id
          ? updatedSequence
          : item
      );

      localStorage.setItem(
        "coldmail-sequences",
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error("Could not update sequence status:", error);
    }
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F5]">
        Loading sequence...
      </div>
    );
  }

  if (!sequence) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F7F5] text-[#193629]">
        <h1 className="text-xl font-bold">Sequence not found</h1>
        <button
          onClick={() => router.push("/sequences")}
          className="mt-4 text-sm font-semibold text-[#32724C]"
        >
          Back to sequences
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#193629]">
      <header className="bg-white border-b border-gray-100 px-6 py-5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/sequences")}
              className="p-2 rounded-lg hover:bg-gray-100"
              title="Back to sequences"
            >
              <ArrowLeft size={19} />
            </button>

            <div>
              <h1 className="text-xl font-bold">
                {sequence.name}
              </h1>
              <p className="text-xs text-gray-500 mt-1">
                Edit your email sequence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-2 rounded-full bg-[#EAF5ED] text-[#32724C]">
              {sequence.status}
            </span>

            <button
              onClick={() => router.push("/sequences")}
              className="bg-[#173D30] hover:bg-[#245B3D] text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2"
            >
              <Save size={16} />
              Done
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-9">
        <section className="bg-white border border-[#E8EEE9] rounded-xl p-5 mb-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold">Sequence overview</h2>
              <p className="text-sm text-gray-500 mt-1">
                {sequence.description || "No description provided."}
              </p>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-2">
                Sequence status
              </label>

              <select
                value={sequence.status}
                onChange={(e) =>
                  updateStatus(
                    e.target.value as Sequence["status"]
                  )
                }
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#75C795]"
              >
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold">Email steps</h2>
            <p className="text-xs text-gray-500 mt-1">
              Build your outreach and follow-up messages.
            </p>
          </div>

          <button
            onClick={addStep}
            className="bg-[#173D30] hover:bg-[#245B3D] text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Plus size={17} />
            Add step
          </button>
        </div>

        <div className="space-y-5">
          {(sequence.emailSteps || []).map((step, index) => (
            <section
              key={step.id}
              className="bg-white border border-[#E8EEE9] rounded-xl overflow-hidden"
            >
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF5ED] text-[#32724C] flex items-center justify-center">
                    <Mail size={19} />
                  </div>

                  <div>
                    <h3 className="font-bold text-sm">
                      Step {index + 1}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {index === 0
                        ? "Initial email"
                        : "Follow-up email"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => deleteStep(step.id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                  title="Delete step"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="p-5 space-y-5">
                {index > 0 && (
                  <div className="flex items-center gap-3 bg-[#F7FAF7] border border-[#E8EEE9] rounded-lg p-4">
                    <Clock size={19} className="text-[#32724C]" />

                    <div className="flex-1">
                      <label className="block text-xs font-semibold mb-1">
                        Wait before this email
                      </label>
                      <p className="text-xs text-gray-400">
                        Delay after the previous step
                      </p>
                    </div>

                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={step.delay}
                      onChange={(e) =>
                        updateStep(
                          step.id,
                          "delay",
                          Math.max(
                            1,
                            Math.min(90, Number(e.target.value))
                          )
                        )
                      }
                      className="w-20 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#75C795]"
                    />

                    <span className="text-xs text-gray-500">
                      days
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Email subject
                  </label>

                  <input
                    value={step.subject}
                    onChange={(e) =>
                      updateStep(step.id, "subject", e.target.value)
                    }
                    placeholder="Enter email subject..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Email message
                  </label>

                  <textarea
                    value={step.content}
                    onChange={(e) =>
                      updateStep(step.id, "content", e.target.value)
                    }
                    placeholder="Write your email message here..."
                    rows={7}
                    className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#75C795] resize-y"
                  />
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-7 bg-[#EAF5ED] border border-[#D9EBDD] rounded-xl p-5">
          <div className="flex items-start gap-3">
            <Clock size={20} className="text-[#32724C] mt-0.5" />

            <div>
              <h3 className="font-semibold text-sm">
                Sequence timing
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                Each follow-up delay is measured from the previous
                email step. These settings are saved locally and
                do not schedule or send emails automatically.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SequenceEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F5F7F5]">
          Loading sequence...
        </div>
      }
    >
      <SequenceEditorContent />
    </Suspense>
  );
}
