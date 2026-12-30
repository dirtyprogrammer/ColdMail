"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Building2,
  Bell,
  Save,
  Check,
  Mail,
  Briefcase,
  LockKeyhole,
  Eye,
  EyeOff,
  Download,
  Database,
  Trash2,
  AtSign,
  Plus,
  Star,
  Unplug,
  ShieldCheck,
  CloudUpload,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { STORAGE_KEYS, readStorage, useLocalStorageValue } from "@/lib/storage";
import { addActivity } from "@/app/lib/activity";
import { createId, downloadFile, getInitials, isValidEmail } from "@/lib/utils";
import type { EmailAccount, EntityId, UserSettings } from "@/lib/types";

const DEFAULT_SETTINGS: UserSettings = {
  fullName: "",
  email: "",
  company: "",
  website: "",
  jobTitle: "",
  emailNotifications: true,
  campaignNotifications: true,
  weeklyReports: false,
};

const EMPTY_ACCOUNTS: EmailAccount[] = [];

export default function SettingsPage() {
  const router = useRouter();
  const toast = useToast();

  const [storedSettings, setStoredSettings] =
    useLocalStorageValue<UserSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  const [emailAccounts, setEmailAccounts] = useLocalStorageValue<EmailAccount[]>(
    STORAGE_KEYS.emailAccounts,
    EMPTY_ACCOUNTS
  );

  const safeAccounts = Array.isArray(emailAccounts)
    ? emailAccounts
    : EMPTY_ACCOUNTS;
  const [connectedAccounts, setConnectedAccounts] = useState<EmailAccount[]>([]);

  const [draftSettings, setDraftSettings] = useState<UserSettings | null>(null);
  const settings: UserSettings = draftSettings ?? {
    ...DEFAULT_SETTINGS,
    ...storedSettings,
  };
  const [saved, setSaved] = useState(false);

  // Password section (pending Phase 3 Supabase Auth)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Email account modal
  const [showAddEmail, setShowAddEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newProvider, setNewProvider] =
    useState<EmailAccount["provider"]>("Gmail");

  // Delete confirmation modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [migrating, setMigrating] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [testSendingId, setTestSendingId] = useState<string | null>(null);
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    let cancelled = false;
    async function loadConnectedAccounts() {
      try {
        const response = await fetch("/api/email-accounts", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load connected accounts.");
        const accounts: EmailAccount[] = (data.accounts || []).map((account: {
          id: string;
          email: string;
          provider: EmailAccount["provider"];
          status: EmailAccount["status"];
          is_default: boolean;
          created_at: string;
        }) => ({
          id: account.id,
          email: account.email,
          provider: account.provider,
          status: account.status,
          isDefault: account.is_default,
          createdAt: account.created_at,
        }));
        if (!cancelled) setConnectedAccounts(accounts);
      } catch (error) {
        if (!cancelled) toast.error("Email accounts unavailable", error instanceof Error ? error.message : "Could not load connected accounts.");
      }
    }
    loadConnectedAccounts();
    return () => { cancelled = true; };
  }, [toast]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("provider") !== "gmail") return;
    const result = params.get("oauth");
    const messages: Record<string, string> = {
      connected: "Gmail connected successfully. Your OAuth tokens are stored securely.",
      denied: "Google authorization was cancelled.",
      invalid_state: "The OAuth session expired or could not be verified. Please try again.",
      server_not_configured: "The server OAuth configuration is incomplete.",
      token_exchange_failed: "Google could not complete the authorization. Please try again.",
      profile_lookup_failed: "ColdMail could not verify the Google account profile.",
      account_storage_failed: "The Gmail account could not be saved. Check the Supabase email account table.",
      token_storage_failed: "The account was found, but its encrypted credentials could not be saved.",
      account_activation_failed: "Credentials were saved, but the account could not be marked connected.",
      connection_failed: "Gmail connection failed. Please try again.",
    };
    if (result && messages[result]) {
      if (result === "connected") toast.success("Gmail connected", messages[result]);
      else toast.error("Gmail connection", messages[result]);
      window.history.replaceState({}, "", "/settings");
    }
  }, [toast]);

  function updateField<K extends keyof UserSettings>(
    field: K,
    value: UserSettings[K]
  ) {
    setDraftSettings((prev) => ({
      ...(prev ?? { ...DEFAULT_SETTINGS, ...storedSettings }),
      [field]: value,
    }));
    setSaved(false);
  }

  function saveSettings() {
    if (settings.email && !isValidEmail(settings.email)) {
      toast.error("Invalid email", "Please enter a valid profile email address.");
      return;
    }
    setStoredSettings(settings);
    setDraftSettings(null);
    setSaved(true);
    addActivity("Settings updated", "Workspace profile and preferences saved.", "settings");
    toast.success("Settings saved");
  }

  function addEmailAccount(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!isValidEmail(cleaned)) {
      toast.error("Invalid email", "Please enter a valid email address.");
      return;
    }
    if (safeAccounts.some((acc) => acc.email === cleaned)) {
      toast.error("Already added", "This email account is already listed.");
      return;
    }
    const account: EmailAccount = {
      id: createId(),
      email: cleaned,
      provider: newProvider,
      isDefault: safeAccounts.length === 0,
      status: "demo",
      createdAt: new Date().toISOString(),
    };
    setEmailAccounts([...safeAccounts, account]);
    addActivity(
      "Demo account added",
      `Added ${cleaned} (${newProvider} demo mode).`,
      "account"
    );
    toast.success("Demo account added", "OAuth connection will be available in Phase 7.");
    setNewEmail("");
    setNewProvider("Gmail");
    setShowAddEmail(false);
  }

  function setDefaultAccount(id: EntityId) {
    setEmailAccounts(
      safeAccounts.map((acc) => ({
        ...acc,
        isDefault: String(acc.id) === String(id),
      }))
    );
    toast.success("Default sender updated");
  }

  function disconnectAccount(id: EntityId) {
    const updated = safeAccounts.filter((acc) => String(acc.id) !== String(id));
    if (updated.length > 0 && !updated.some((acc) => acc.isDefault)) {
      updated[0] = { ...updated[0], isDefault: true };
    }
    setEmailAccounts(updated);
    toast.success("Account removed");
  }

  async function handleGmailSelfTest(account: EmailAccount) {
    if (!window.confirm(`Send one test email to your own connected Gmail address (${account.email})?`)) {
      return;
    }
    setTestSendingId(String(account.id));
    try {
      const response = await fetch("/api/email-accounts/test-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: account.id,
          confirmation: "SEND_TEST_TO_MY_CONNECTED_ACCOUNT",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error("Gmail test failed", data.error || "Could not send the test email.");
        return;
      }
      toast.success("Test email sent", "Check the inbox of your connected Gmail account.");
    } catch {
      toast.error("Gmail test failed", "Could not reach the local ColdMail server.");
    } finally {
      setTestSendingId(null);
    }
  }

  async function handleUpdatePassword() {
    if (!supabaseReady) {
      toast.info("Supabase not configured", "Add Supabase env vars to enable real password updates.");
      return;
    }
    if (newPassword.length < 10) {
      toast.error("Password too short", "Use at least 10 characters.");
      return;
    }
    setUpdatingPassword(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = (await supabase?.auth.updateUser({ password: newPassword })) ?? {
      error: new Error("Auth unavailable"),
    };
    setUpdatingPassword(false);
    if (error) {
      toast.error("Update failed", error.message);
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    toast.success("Password updated");
  }

  async function handleImportLocalToCloud() {
    setMigrating(true);
    try {
      const response = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leads: readStorage(STORAGE_KEYS.leads, []),
          campaigns: readStorage(STORAGE_KEYS.campaigns, []),
          sequences: readStorage(STORAGE_KEYS.sequences, []),
          templates: readStorage(STORAGE_KEYS.templates, []),
          drafts: readStorage(STORAGE_KEYS.drafts, []),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error("Migration unavailable", data.error || "Sign in with Supabase first.");
        return;
      }
      toast.success(
        "Local data imported",
        `${data.summary.leadsImported} leads, ${data.summary.campaignsImported} campaigns, ${data.summary.templatesImported} templates, ${data.summary.draftsImported} drafts.`
      );
    } catch {
      toast.error("Migration failed", "Could not reach /api/migrate.");
    } finally {
      setMigrating(false);
    }
  }

  async function handleConfirmDeleteAccount() {
    if (!supabaseReady) {
      setShowDeleteConfirm(false);
      toast.info(
        "Local mode",
        "No cloud account is connected yet."
      );
      return;
    }
    if (deleteText !== "DELETE") {
      toast.error('Type "DELETE" to confirm permanent account deletion.');
      return;
    }
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation: "DELETE" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Deletion failed", data.error || "Could not delete account.");
      return;
    }
    setShowDeleteConfirm(false);
    toast.success("Account deleted");
    router.push("/");
  }

  function exportWorkspaceData() {
    const workspaceData = {
      exportedAt: new Date().toISOString(),
      settings: readStorage(STORAGE_KEYS.settings, {}),
      leads: readStorage(STORAGE_KEYS.leads, []),
      campaigns: readStorage(STORAGE_KEYS.campaigns, []),
      sequences: readStorage(STORAGE_KEYS.sequences, []),
      templates: readStorage(STORAGE_KEYS.templates, []),
      savedEmails: readStorage(STORAGE_KEYS.drafts, []),
      activities: readStorage(STORAGE_KEYS.activity, []),
      emailAccounts: readStorage(STORAGE_KEYS.emailAccounts, []),
      supportRequests: readStorage(STORAGE_KEYS.supportRequests, []),
    };
    downloadFile(
      JSON.stringify(workspaceData, null, 2),
      "ColdMail-Workspace-Backup.json",
      "application/json"
    );
    toast.success("Workspace exported", "Backup downloaded as JSON.");
  }

  const displayedAccounts = [
    ...connectedAccounts,
    ...safeAccounts.filter((local) => !connectedAccounts.some((remote) => remote.email.toLowerCase() === local.email.toLowerCase())),
  ];
  const initials = getInitials(settings.fullName, "U");

  return (
    <AppShell
      title="Settings"
      breadcrumb="Workspace / Settings"
      description="Manage your profile, company, notification preferences, and accounts."
      actions={
        <Button onClick={saveSettings}>
          {saved ? <Check size={16} /> : <Save size={16} />}
          {saved ? "Saved" : "Save changes"}
        </Button>
      }
    >
      <div className="max-w-4xl space-y-6">
        {/* Profile Overview */}
        <Card className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#B9F1D1] text-xl font-bold text-[#173D30]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold text-[#14241E]">
                {settings.fullName || "Your Name"}
              </h2>
              <p className="truncate text-sm text-[#66786E]">
                {settings.email || "No email set"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="mint">
                  <Briefcase size={12} />
                  {settings.jobTitle || "Add job title"}
                </Badge>
                {settings.company && (
                  <span className="text-xs text-[#7D8E84]">{settings.company}</span>
                )}
              </div>
            </div>
            <Badge variant="success">Workspace Active</Badge>
          </div>
        </Card>

        {/* Profile Information */}
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
              <User size={19} />
            </div>
            <div>
              <h3 className="font-bold text-[#14241E]">Profile Information</h3>
              <p className="text-xs text-[#7D8E84]">
                Update your personal workspace details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Full name
              </label>
              <input
                value={settings.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-[#DCE5DE] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#62B98B]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Job title
              </label>
              <input
                value={settings.jobTitle}
                onChange={(e) => updateField("jobTitle", e.target.value)}
                placeholder="e.g. Founder"
                className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
          </div>
        </Card>

        {/* Company Information */}
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
              <Building2 size={19} />
            </div>
            <div>
              <h3 className="font-bold text-[#14241E]">Company Information</h3>
              <p className="text-xs text-[#7D8E84]">
                Details about your business or organization.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Company name
              </label>
              <input
                value={settings.company}
                onChange={(e) => updateField("company", e.target.value)}
                placeholder="Enter company name"
                className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Company website
              </label>
              <input
                type="url"
                value={settings.website}
                onChange={(e) => updateField("website", e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 text-sm outline-none focus:border-[#62B98B]"
              />
            </div>
          </div>
        </Card>

        {/* Notification Preferences */}
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
              <Bell size={19} />
            </div>
            <div>
              <h3 className="font-bold text-[#14241E]">
                Notification Preferences
              </h3>
              <p className="text-xs text-[#7D8E84]">
                Choose which notifications you want enabled.
              </p>
            </div>
          </div>

          <div className="space-y-4">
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
                  <p className="text-sm font-medium text-[#14241E]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#7D8E84]">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label={item.title}
                  aria-checked={settings[item.key]}
                  onClick={() => updateField(item.key, !settings[item.key])}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    settings[item.key] ? "bg-[#2E7855]" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${
                      settings[item.key] ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* Email Accounts */}
        <Card className="p-6">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
                <AtSign size={19} />
              </div>
              <div>
                <h3 className="font-bold text-[#14241E]">Email Accounts</h3>
                <p className="text-xs text-[#7D8E84]">
                  Connect your Gmail account securely with Google OAuth.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => window.location.assign("/api/oauth/gmail/start")}
              >
                <Mail size={15} /> Connect Gmail
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setShowAddEmail(true)}>
                <Plus size={15} /> Add demo account
              </Button>
            </div>
          </div>

          {displayedAccounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D3E0D7] bg-[#FAFCFA] px-4 py-10 text-center">
              <Mail size={26} className="mx-auto mb-2 text-[#8B9C92]" />
              <p className="text-sm font-medium text-[#14241E]">
                No email accounts added
              </p>
              <p className="mt-1 text-xs text-[#7D8E84]">
                Connect Gmail above to authorize your account. Demo accounts are not connected to Google.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedAccounts.map((account) => (
                <div
                  key={String(account.id)}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5ECE6] bg-[#FAFCFA] p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF5ED] text-[#32724C]">
                      <Mail size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#14241E]">
                        {account.email}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-xs text-[#66786E]">
                          {account.provider}
                        </span>
                        <Badge variant={account.status === "connected" ? "success" : account.status === "expired" || account.status === "revoked" ? "warning" : "warning"}>
                          {account.status === "connected" ? "Connected" : account.status === "expired" ? "Expired" : account.status === "revoked" ? "Revoked" : "Demo only"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  {account.status === "connected" && account.provider.toLowerCase() === "gmail" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={testSendingId === String(account.id)}
                        onClick={() => handleGmailSelfTest(account)}
                      >
                        <Mail size={13} /> Send self-test
                      </Button>
                    </div>
                  )}
                  {account.status === "demo" && <div className="flex flex-wrap items-center gap-2">
                    {account.isDefault ? (
                      <Badge variant="success">
                        <Star size={12} /> Default
                      </Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setDefaultAccount(account.id)}
                      >
                        Set Default
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => disconnectAccount(account.id)}
                    >
                      <Unplug size={13} /> Disconnect
                    </Button>
                  </div>}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Security */}
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
              <LockKeyhole size={19} />
            </div>
            <div>
              <h3 className="font-bold text-[#14241E]">Password &amp; Security</h3>
              <p className="text-xs text-[#7D8E84]">
                Authentication backend connects in Phase 3 (Supabase Auth).
              </p>
            </div>
          </div>

          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" />
            <span>
              Passwords are never stored in browser localStorage. Real password
              updates and session management will be enabled once authentication
              is connected.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="relative">
              <label className="mb-1.5 block text-sm font-medium">
                Current password
              </label>
              <input
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled
                placeholder="Connect auth in Phase 3"
                className="w-full rounded-lg border border-[#DCE5DE] bg-gray-50 px-3.5 py-2.5 pr-10 text-sm text-gray-400"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((p) => !p)}
                aria-label="Toggle current password visibility"
                className="absolute right-3 top-9 text-gray-400"
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="relative">
              <label className="mb-1.5 block text-sm font-medium">
                New password
              </label>
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={!supabaseReady}
                placeholder={supabaseReady ? "At least 10 characters" : "Connect Supabase Auth first"}
                className="w-full rounded-lg border border-[#DCE5DE] px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#62B98B] disabled:bg-gray-50 disabled:text-gray-400"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                aria-label="Toggle new password visibility"
                className="absolute right-3 top-9 text-gray-400"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {supabaseReady && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button size="sm" loading={updatingPassword} onClick={handleUpdatePassword}>
                Update password
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const supabase = createSupabaseBrowserClient();
                  await supabase?.auth.signOut({ scope: "others" });
                  toast.success("Other sessions signed out");
                }}
              >
                Sign out other sessions
              </Button>
            </div>
          )}
        </Card>

        {/* Account Management */}
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#32724C]">
              <Database size={19} />
            </div>
            <div>
              <h3 className="font-bold text-[#14241E]">Account Management</h3>
              <p className="text-xs text-[#7D8E84]">
                Export your data or manage your workspace.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#D4E8DA] bg-[#F2F9F4] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-[#173D30]">
                  Import Local Workspace to Cloud
                </p>
                <p className="mt-0.5 text-xs text-[#466353]">
                  Migrate existing browser data into your authenticated Supabase account.
                </p>
              </div>
              <Button
                size="sm"
                loading={migrating}
                onClick={handleImportLocalToCloud}
              >
                <CloudUpload size={14} /> Import to Cloud
              </Button>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5ECE6] bg-[#FAFCFA] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-[#14241E]">
                  Export Workspace Data
                </p>
                <p className="mt-0.5 text-xs text-[#7D8E84]">
                  Download a JSON backup of all saved workspace records.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={exportWorkspaceData}>
                <Download size={14} /> Export JSON
              </Button>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-red-700">
                  Delete Account
                </p>
                <p className="mt-0.5 text-xs text-red-600/80">
                  Permanent account deletion requires connected authentication (Phase 3/9).
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={14} /> Delete Account
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={showAddEmail}
        onClose={() => setShowAddEmail(false)}
        title="Add demo email account"
        description="This creates a local demo entry only. Use Connect Gmail for a real Google OAuth connection."
        maxWidth="sm"
      >
        <form onSubmit={addEmailAccount} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Email address *
            </label>
            <input
              required
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-lg border border-[#DCE5DE] px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Provider</label>
            <select
              value={newProvider}
              onChange={(e) =>
                setNewProvider(e.target.value as EmailAccount["provider"])
              }
              className="w-full rounded-lg border border-[#DCE5DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#62B98B]"
            >
              <option value="Gmail">Gmail</option>
              <option value="Outlook">Outlook</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setShowAddEmail(false)}>
              Cancel
            </Button>
            <Button type="submit">Add demo account</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setDeleteText("");
        }}
        title={supabaseReady ? "Delete account permanently?" : "Account deletion unavailable in local mode"}
        description={
          supabaseReady
            ? 'This permanently deletes your profile, leads, campaigns, sequences, drafts, and tokens. Type DELETE to confirm.'
            : "No remote Supabase account is connected yet."
        }
        maxWidth="sm"
      >
        {supabaseReady && (
          <input
            value={deleteText}
            onChange={(e) => setDeleteText(e.target.value)}
            placeholder="Type DELETE"
            className="mb-4 w-full rounded-lg border border-red-200 px-3 py-2.5 text-sm outline-none focus:border-red-500"
          />
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setShowDeleteConfirm(false);
              setDeleteText("");
            }}
          >
            Cancel
          </Button>
          <Button
            variant={supabaseReady ? "danger" : "primary"}
            onClick={handleConfirmDeleteAccount}
          >
            {supabaseReady ? "Permanently Delete" : "Understood"}
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
