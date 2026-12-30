
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Building2,
  Bell,
  Save,
  Check,
  ShieldCheck,
  Camera,
  Mail,
  Briefcase,
  LockKeyhole,
  Eye,
  EyeOff,
  Monitor,
  Smartphone,
  MapPin,
  Clock,
  LogOut,
  Download,
  Database,
  Trash2,
  AlertTriangle,
  AtSign,
  Plus,
  Star,
  Unplug,
  X,
} from "lucide-react";

type Settings = {
  fullName: string;
  email: string;
  company: string;
  website: string;
  jobTitle: string;
  emailNotifications: boolean;
  campaignNotifications: boolean;
  weeklyReports: boolean;
};

type EmailAccount = {
  id: number;
  email: string;
  provider: "Gmail" | "Outlook" | "Other";
  isDefault: boolean;
};

const defaultSettings: Settings = {
  fullName: "",
  email: "",
  company: "",
  website: "",
  jobTitle: "",
  emailNotifications: true,
  campaignNotifications: true,
  weeklyReports: false,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  // Password & Security states
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordMessage, setPasswordMessage] = useState("");
  // Active Sessions & Login Activity
const [sessions, setSessions] = useState([
  {
    id: 1,
    device: "Current Browser",
    browser: "Chrome on Windows",
    location: "Current device",
    lastActive: "Active now",
    current: true,
  },
  {
    id: 2,
    device: "Previous Session",
    browser: "Other browser",
    location: "Unknown location",
    lastActive: "Previously active",
    current: false,
  },
]);

const [sessionMessage, setSessionMessage] = useState("");
const [showDeleteConfirmation, setShowDeleteConfirmation] =useState(false);
// Email Account states
const [emailAccounts, setEmailAccounts] = useState<EmailAccount[]>([]);
const [showAddEmail, setShowAddEmail] = useState(false);
const [newEmail, setNewEmail] = useState("");
const [newProvider, setNewProvider] =
  useState<EmailAccount["provider"]>("Gmail");
const [emailAccountMessage, setEmailAccountMessage] = useState("");


  useEffect(() => {
    try {
      const stored = localStorage.getItem("coldmail-settings");

      if (stored) {
        setSettings({
          ...defaultSettings,
          ...JSON.parse(stored),
        });
      }
    } catch (error) {
      console.error("Could not load settings:", error);
    }
    const storedAccounts = localStorage.getItem("coldmail-email-accounts");

if (storedAccounts) {
  setEmailAccounts(JSON.parse(storedAccounts));
}

    setLoaded(true);
  }, []);

  function updateField<K extends keyof Settings>(
    field: K,
    value: Settings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSaved(false);
  }

  function saveSettings() {
    try {
      localStorage.setItem("coldmail-settings", JSON.stringify(settings));
      setSaved(true);
    } catch (error) {
      console.error("Could not save settings:", error);
      alert("Could not save settings. Please try again.");
    }
  }

  function saveEmailAccounts(accounts: EmailAccount[]) {
  setEmailAccounts(accounts);
  localStorage.setItem("coldmail-email-accounts", JSON.stringify(accounts));
}

function addEmailAccount() {
  const email = newEmail.trim().toLowerCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setEmailAccountMessage("Please enter a valid email address.");
    return;
  }

  if (emailAccounts.some((account) => account.email === email)) {
    setEmailAccountMessage("This email account has already been added.");
    return;
  }

  const account: EmailAccount = {
    id: Date.now(),
    email,
    provider: newProvider,
    isDefault: emailAccounts.length === 0,
  };

  saveEmailAccounts([...emailAccounts, account]);
  setNewEmail("");
  setNewProvider("Gmail");
  setShowAddEmail(false);
  setEmailAccountMessage("Demo email account added successfully.");
}

function setDefaultEmailAccount(id: number) {
  const updated = emailAccounts.map((account) => ({
    ...account,
    isDefault: account.id === id,
  }));

  saveEmailAccounts(updated);
  setEmailAccountMessage("Default sender updated.");
}

function disconnectEmailAccount(id: number) {
  const updated = emailAccounts.filter((account) => account.id !== id);

  if (updated.length > 0 && !updated.some((account) => account.isDefault)) {
    updated[0].isDefault = true;
  }

  saveEmailAccounts(updated);
  setEmailAccountMessage("Demo email account disconnected.");
}

  function exportWorkspaceData() {
  try {
    const workspaceData = {
      exportedAt: new Date().toISOString(),
      settings: JSON.parse(
        localStorage.getItem("coldmail-settings") || "{}"
      ),
      leads: JSON.parse(
        localStorage.getItem("coldmail-leads") || "[]"
      ),
      campaigns: JSON.parse(
        localStorage.getItem("coldmail-campaigns") || "[]"
      ),
      sequences: JSON.parse(
        localStorage.getItem("coldmail-sequences") || "[]"
      ),
      templates: JSON.parse(
        localStorage.getItem("coldmail-templates") || "[]"
      ),
      savedEmails: JSON.parse(
        localStorage.getItem("coldmail-saved-emails") || "[]"
      ),
      activities: JSON.parse(
        localStorage.getItem("coldmail-activity") || "[]"
      ),
    };

    const blob = new Blob(
      [JSON.stringify(workspaceData, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ColdMail-Workspace-Backup.json";
    link.click();

    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Export failed:", error);
    alert("Could not export workspace data.");
  }
}

  const initials =
    settings.fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U";

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#07130f] text-white flex items-center justify-center">
        Loading settings...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#07130f] text-white px-5 py-8 md:px-10">
      <div className="max-w-5xl mx-auto">

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-8"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Header */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-9">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-sm mb-2">
              <ShieldCheck size={17} />
              Workspace Preferences
            </div>

            <h1 className="text-3xl font-bold">Settings</h1>

            <p className="text-gray-400 mt-2">
              Manage your profile, company and notification preferences.
            </p>
          </div>

          <button
            onClick={saveSettings}
            className="flex items-center justify-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-[#07130f] font-semibold px-5 py-3 rounded-xl transition"
          >
            {saved ? <Check size={18} /> : <Save size={18} />}
            {saved ? "Saved" : "Save Changes"}
          </button>
        </div>

        {/* Profile Overview */}

        <section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">

            <div className="relative w-20 h-20 shrink-0">
              <div className="w-20 h-20 rounded-full bg-[#B9F1D1] text-[#173D30] flex items-center justify-center text-2xl font-bold">
                {initials}
              </div>

              <div className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-emerald-400 border-4 border-[#10221a] flex items-center justify-center">
                <Camera size={12} className="text-[#07130f]" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold truncate">
                {settings.fullName || "Your Name"}
              </h2>

              <p className="text-sm text-gray-400 mt-1 truncate">
                {settings.email || "Your email address"}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 px-3 py-1.5 rounded-full">
                  <Briefcase size={13} />
                  {settings.jobTitle || "Add your job title"}
                </span>

                {settings.company && (
                  <span className="text-xs text-gray-400">
                    {settings.company}
                  </span>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 px-3 py-2 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Workspace Active
              </span>
            </div>

          </div>
        </section>

        {/* Profile Settings */}

        <section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-emerald-500/10">
              <User size={21} className="text-emerald-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Profile Information
              </h2>
              <p className="text-sm text-gray-400">
                Update your personal workspace details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Full Name
              </label>

              <input
                value={settings.fullName}
                onChange={(e) =>
                  updateField("fullName", e.target.value)
                }
                placeholder="Enter your full name"
                className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    updateField("email", e.target.value)
                  }
                  placeholder="Enter your email"
                  className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Job Title
              </label>

              <input
                value={settings.jobTitle}
                onChange={(e) =>
                  updateField("jobTitle", e.target.value)
                }
                placeholder="e.g. Founder"
                className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-400"
              />
            </div>

          </div>
        </section>

        {/* Company Settings */}

        <section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-blue-500/10">
              <Building2 size={21} className="text-blue-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Company Information
              </h2>
              <p className="text-sm text-gray-400">
                Details about your business or organization.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Company Name
              </label>

              <input
                value={settings.company}
                onChange={(e) =>
                  updateField("company", e.target.value)
                }
                placeholder="Enter company name"
                className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Company Website
              </label>

              <input
                type="url"
                value={settings.website}
                onChange={(e) =>
                  updateField("website", e.target.value)
                }
                placeholder="https://example.com"
                className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-400"
              />
            </div>

          </div>
        </section>

        {/* Notification Settings */}

        <section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">

          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-purple-500/10">
              <Bell size={21} className="text-purple-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Notification Preferences
              </h2>

              <p className="text-sm text-gray-400">
                Choose which notifications you want to enable.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {[
              {
                key: "emailNotifications" as const,
                title: "Email Notifications",
                description: "Receive updates about your workspace.",
              },
              {
                key: "campaignNotifications" as const,
                title: "Campaign Notifications",
                description: "Get notified about campaign updates.",
              },
              {
                key: "weeklyReports" as const,
                title: "Weekly Reports",
                description: "Enable weekly workspace summary preferences.",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium">
                    {item.title}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-label={item.title}
                  aria-checked={settings[item.key]}
                  onClick={() =>
                    updateField(item.key, !settings[item.key])
                  }
                  className={`relative w-12 h-6 rounded-full transition ${
                    settings[item.key]
                      ? "bg-emerald-400"
                      : "bg-gray-600"
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      settings[item.key] ? "left-7" : "left-1"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

        </section>

        {/* Password & Security */}

        <section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">

          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-emerald-500/10">
              <LockKeyhole size={21} className="text-emerald-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Password & Security
              </h2>
              <p className="text-sm text-gray-400">
                Manage your account security settings.
              </p>
            </div>
          </div>

          <div className="space-y-5">

            {/* Current Password */}

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Current Password
              </label>

              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="off"
                  className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 pr-12 text-white outline-none focus:border-emerald-400"
                />

                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* New Password */}

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                New Password
              </label>

              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 pr-12 text-white outline-none focus:border-emerald-400"
                />

                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <p className="text-xs text-gray-500 mt-2">
                Use at least 12 characters, including a mix of letters, numbers and symbols.
              </p>
            </div>

            {/* Confirm Password */}

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Confirm New Password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  className="w-full bg-[#0b1a13] border border-[#294333] rounded-xl px-4 py-3 pr-12 text-white outline-none focus:border-emerald-400"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setPasswordMessage(
                  "Password changes require account authentication, which is not connected yet."
                );
              }}
              className="bg-emerald-500 hover:bg-emerald-400 text-[#07130c] font-semibold px-6 py-3 rounded-xl transition"
            >
              Update Password
            </button>

            {passwordMessage && (
              <p className="text-sm text-emerald-400">
                {passwordMessage}
              </p>
            )}

          </div>
        </section>


{/* Active Sessions & Login Activity */}

<section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">

  <div className="flex items-center gap-3 mb-6">
    <div className="p-3 rounded-xl bg-blue-500/10">
      <ShieldCheck size={21} className="text-blue-400" />
    </div>

    <div>
      <h2 className="text-lg font-semibold">
        Active Sessions & Login Activity
      </h2>
      <p className="text-sm text-gray-400">
        Review devices and recent account activity.
      </p>
    </div>
  </div>

  <div className="flex items-center justify-between gap-3 mb-4">
    <h3 className="font-medium text-sm">Active Sessions</h3>
    <span className="text-xs text-emerald-400">
      {sessions.length} session(s)
    </span>
  </div>

  <div className="space-y-3">
    {sessions.map((session) => (
      <div
        key={session.id}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0b1a13] border border-[#294333] rounded-xl p-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-500/10">
            {session.device === "Current Browser" ? (
              <Monitor size={21} className="text-emerald-400" />
            ) : (
              <Smartphone size={21} className="text-gray-400" />
            )}
          </div>

          <div>
            <p className="text-sm font-medium">
              {session.device}
            </p>

            <p className="text-xs text-gray-400 mt-1">
              {session.browser}
            </p>

            <p className="text-xs text-gray-500 mt-1">
              {session.location} · {session.lastActive}
            </p>
          </div>
        </div>

        {session.current ? (
          <span className="text-xs text-emerald-300 bg-emerald-500/10 px-3 py-2 rounded-full w-fit">
            This device
          </span>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSessions((previous) =>
                previous.filter((item) => item.id !== session.id)
              );
              setSessionMessage("Demo session removed.");
            }}
            className="text-xs text-red-400 hover:text-red-300 border border-red-500/20 px-3 py-2 rounded-lg w-fit"
          >
            Remove session
          </button>
        )}
      </div>
    ))}
  </div>

  <div className="border-t border-[#294333] my-6" />

  <h3 className="font-medium text-sm mb-4">
    Recent Login Activity
  </h3>

  <div className="space-y-4">
    <div className="flex items-start gap-3">
      <div className="p-2 rounded-lg bg-emerald-500/10">
        <Check size={17} className="text-emerald-400" />
      </div>

      <div>
        <p className="text-sm font-medium">
          Successful sign-in
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Current browser · Current session
        </p>
      </div>
    </div>

    <div className="flex items-start gap-3">
      <div className="p-2 rounded-lg bg-blue-500/10">
        <Clock size={17} className="text-blue-400" />
      </div>

      <div>
        <p className="text-sm font-medium">
          Previous session
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Sample login activity · No real login records available
        </p>
      </div>
    </div>
  </div>

  <div className="mt-6">
    <button
      type="button"
      onClick={() => {
        setSessions((previous) =>
          previous.filter((session) => session.current)
        );
        setSessionMessage("Other demo sessions have been removed.");
      }}
      disabled={sessions.every((session) => session.current)}
      className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 disabled:opacity-40 disabled:cursor-not-allowed transition"
    >
      <LogOut size={17} />
      Sign Out Other Sessions
    </button>
  </div>

  {sessionMessage && (
    <p className="text-sm text-emerald-400 mt-4">
      {sessionMessage}
    </p>
  )}

  <p className="text-xs text-gray-500 mt-5">
    This is demonstration data. Actual device tracking and session
    termination require a connected authentication backend.
  </p>

</section>


{/* Account Management */}

<section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">

  <div className="flex items-center gap-3 mb-6">
    <div className="p-3 rounded-xl bg-purple-500/10">
      <Database size={21} className="text-purple-400" />
    </div>

    <div>
      <h2 className="text-lg font-semibold">
        Account Management
      </h2>
      <p className="text-sm text-gray-400">
        Manage your account and workspace data.
      </p>
    </div>
  </div>

  {/* Account Status */}

  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0b1a13] border border-[#294333] rounded-xl p-4 mb-4">
    <div>
      <p className="text-sm font-medium">Account Status</p>
      <p className="text-xs text-gray-400 mt-1">
        Your workspace is currently active.
      </p>
    </div>

    <span className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 px-3 py-2 rounded-full w-fit">
      <span className="w-2 h-2 rounded-full bg-emerald-400" />
      Active
    </span>
  </div>

  {/* Export Data */}

  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0b1a13] border border-[#294333] rounded-xl p-4 mb-4">
    <div className="flex items-center gap-3">
      <div className="p-3 rounded-xl bg-blue-500/10">
        <Download size={20} className="text-blue-400" />
      </div>

      <div>
        <p className="text-sm font-medium">
          Export Workspace Data
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Download a backup of your saved workspace information.
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={exportWorkspaceData}
      className="flex items-center justify-center gap-2 bg-[#183528] hover:bg-[#234a37] border border-[#315b43] text-emerald-300 text-sm px-4 py-2.5 rounded-xl transition"
    >
      <Download size={16} />
      Export Data
    </button>
  </div>

  {/* Delete Account */}

  <div className="border border-red-500/20 bg-red-500/5 rounded-xl p-4">
    <div className="flex items-start gap-3">
      <div className="p-3 rounded-xl bg-red-500/10">
        <Trash2 size={20} className="text-red-400" />
      </div>

      <div className="flex-1">
        <h3 className="text-sm font-semibold text-red-300">
          Delete Account
        </h3>

        <p className="text-xs text-gray-400 mt-1 leading-relaxed">
          Account deletion is a permanent action. This demo only
          displays a confirmation and does not delete any data.
        </p>

        <button
          type="button"
          onClick={() => setShowDeleteConfirmation(true)}
          className="mt-4 text-sm font-medium text-red-400 hover:text-red-300 border border-red-500/30 px-4 py-2 rounded-lg transition"
        >
          Delete Account
        </button>
      </div>
    </div>
  </div>

  {/* Confirmation Dialog */}

  {showDeleteConfirmation && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md bg-[#10221a] border border-red-500/30 rounded-2xl p-6 shadow-2xl">

        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-xl bg-red-500/10">
            <AlertTriangle size={22} className="text-red-400" />
          </div>

          <h3 className="text-lg font-semibold">
            Delete Account?
          </h3>
        </div>

        <p className="text-sm text-gray-400 leading-relaxed">
          This is a frontend demonstration. No account or workspace
          data will actually be deleted.
        </p>

        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={() => setShowDeleteConfirmation(false)}
            className="px-4 py-2.5 rounded-xl bg-[#20372a] hover:bg-[#294635] text-sm"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteConfirmation(false)}
            className="px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white text-sm font-semibold"
          >
            Got It
          </button>
        </div>

      </div>
    </div>
  )}

</section>


{/* Email Accounts */}

<section className="bg-[#10221a] border border-[#203a2c] rounded-2xl p-6 mb-6">

  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
    <div className="flex items-center gap-3">
      <div className="p-3 rounded-xl bg-blue-500/10">
        <AtSign size={21} className="text-blue-400" />
      </div>

      <div>
        <h2 className="text-lg font-semibold">Email Accounts</h2>
        <p className="text-sm text-gray-400">
          Manage your sender email accounts.
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={() => {
        setShowAddEmail(!showAddEmail);
        setEmailAccountMessage("");
      }}
      className="flex items-center justify-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-[#07130f] font-semibold px-4 py-2.5 rounded-xl transition"
    >
      <Plus size={17} />
      Add Account
    </button>
  </div>

  {/* Add Account Form */}

  {showAddEmail && (
    <div className="bg-[#0b1a13] border border-[#294333] rounded-xl p-5 mb-5">
      <h3 className="font-medium text-sm mb-4">Add Email Account</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-300 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full bg-[#10221a] border border-[#294333] rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-300 mb-2">
            Email Provider
          </label>
          <select
            value={newProvider}
            onChange={(e) =>
              setNewProvider(e.target.value as EmailAccount["provider"])
            }
            className="w-full bg-[#10221a] border border-[#294333] rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-400"
          >
            <option value="Gmail">Gmail</option>
            <option value="Outlook">Outlook</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-3 mt-5">
        <button
          type="button"
          onClick={() => {
            setShowAddEmail(false);
            setEmailAccountMessage("");
          }}
          className="px-4 py-2.5 text-sm text-gray-300 hover:text-white"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={addEmailAccount}
          className="px-5 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-[#07130f] text-sm font-semibold rounded-xl"
        >
          Add Account
        </button>
      </div>
    </div>
  )}

  {/* Connected Accounts */}

  {emailAccounts.length === 0 ? (
    <div className="text-center py-10 border border-dashed border-[#294333] rounded-xl">
      <Mail size={30} className="text-gray-500 mx-auto mb-3" />
      <p className="text-sm font-medium">No email accounts added</p>
      <p className="text-xs text-gray-500 mt-1">
        Add a sender account to get started.
      </p>
    </div>
  ) : (
    <div className="space-y-3">
      {emailAccounts.map((account) => (
        <div
          key={account.id}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0b1a13] border border-[#294333] rounded-xl p-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-3 rounded-xl bg-emerald-500/10">
              <Mail size={20} className="text-emerald-400" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium break-all">
                {account.email}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {account.provider} · Demo account
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {account.isDefault ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 px-3 py-2 rounded-full">
                <Star size={13} />
                Default
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setDefaultEmailAccount(account.id)}
                className="text-xs text-gray-300 hover:text-emerald-300 border border-[#31513d] px-3 py-2 rounded-lg"
              >
                Set Default
              </button>
            )}

            <button
              type="button"
              onClick={() => disconnectEmailAccount(account.id)}
              className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 border border-red-500/20 px-3 py-2 rounded-lg"
            >
              <Unplug size={14} />
              Disconnect
            </button>
          </div>
        </div>
      ))}
    </div>
  )}

  {emailAccountMessage && (
    <p className="text-sm text-emerald-400 mt-4">
      {emailAccountMessage}
    </p>
  )}

  <p className="text-xs text-gray-500 mt-5">
    Demo mode: Adding an account does not connect to Gmail or Outlook.
    Secure OAuth integration will be added later.
  </p>

</section>




        {/* Save Settings */}

        <div className="flex justify-end pb-8">
          <button
            onClick={saveSettings}
            className="flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-[#07130f] font-semibold px-6 py-3 rounded-xl transition"
          >
            {saved ? <Check size={18} /> : <Save size={18} />}
            {saved ? "Changes Saved" : "Save Settings"}
          </button>
        </div>

      </div>
    </main>
  );
}
