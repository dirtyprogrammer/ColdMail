"use client";

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Mail,
  LayoutDashboard,
  Users,
  Sparkles,
  Send,
  CalendarClock,
  FileText,
  ChartNoAxesCombined,
  Activity as ActivityIcon,
  Settings,
  HelpCircle,
  Menu,
  X,
  Bell,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  LogOut,
  LogIn,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn, formatRelativeTime, getInitials } from "@/lib/utils";
import {
  STORAGE_KEYS,
  useLocalStorageValue,
} from "@/lib/storage";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/lib/activity";
import type { Activity, EntityId, UserSettings } from "@/lib/types";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Leads", href: "/leads", icon: Users },
  { name: "AI Email Writer", href: "/writer", icon: Sparkles },
  { name: "Campaigns", href: "/campaigns", icon: Send },
  { name: "Sequences", href: "/sequences", icon: CalendarClock },
  { name: "Email Templates", href: "/templates", icon: FileText },
  { name: "Analytics", href: "/analytics", icon: ChartNoAxesCombined },
  { name: "Activity", href: "/activity", icon: ActivityIcon },
];

const EMPTY_ACTIVITIES: Activity[] = [];
const EMPTY_IDS: EntityId[] = [];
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

interface AppShellProps {
  title: string;
  breadcrumb?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

function SidebarNavLinks({
  collapsed,
  isMobile,
  onNavigate,
}: {
  collapsed: boolean;
  isMobile: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const isRouteActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={!isMobile && collapsed ? item.name : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors",
                active
                  ? "bg-[#294738] font-semibold text-[#B9F1D1]"
                  : "text-[#B6C7BD] hover:bg-white/5 hover:text-white",
                !isMobile && collapsed && "justify-center px-2"
              )}
            >
              <Icon size={18} className="shrink-0" />
              {(isMobile || !collapsed) && (
                <span className="truncate">{item.name}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-white/10 px-3 pb-2 pt-3">
        <Link
          href="/support"
          onClick={onNavigate}
          title={!isMobile && collapsed ? "Help & Support" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors",
            isRouteActive("/support")
              ? "bg-[#294738] font-semibold text-[#B9F1D1]"
              : "text-[#B6C7BD] hover:bg-white/5 hover:text-white",
            !isMobile && collapsed && "justify-center px-2"
          )}
        >
          <HelpCircle size={18} className="shrink-0" />
          {(isMobile || !collapsed) && <span>Help &amp; Support</span>}
        </Link>

        <Link
          href="/settings"
          onClick={onNavigate}
          title={!isMobile && collapsed ? "Settings" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors",
            isRouteActive("/settings")
              ? "bg-[#294738] font-semibold text-[#B9F1D1]"
              : "text-[#B6C7BD] hover:bg-white/5 hover:text-white",
            !isMobile && collapsed && "justify-center px-2"
          )}
        >
          <Settings size={18} className="shrink-0" />
          {(isMobile || !collapsed) && <span>Settings</span>}
        </Link>
      </div>
    </>
  );
}

export function AppShell({
  title,
  breadcrumb = "Workspace",
  description,
  actions,
  children,
}: AppShellProps) {
  const router = useRouter();
  const supabaseConfigured = isSupabaseConfigured();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);

  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const [activities] = useLocalStorageValue<Activity[]>(
    STORAGE_KEYS.activity,
    EMPTY_ACTIVITIES
  );
  const [readIds] = useLocalStorageValue<EntityId[]>(
    STORAGE_KEYS.readNotifications,
    EMPTY_IDS
  );
  const [settings] = useLocalStorageValue<UserSettings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const safeActivities = Array.isArray(activities) ? activities : EMPTY_ACTIVITIES;
  const safeReadIds = Array.isArray(readIds) ? readIds : EMPTY_IDS;
  const readSet = new Set(safeReadIds.map((id) => String(id)));

  const unreadCount = safeActivities.filter(
    (item) => !readSet.has(String(item.id))
  ).length;

  const displayName = settings?.fullName?.trim() || "My Workspace";
  const displaySubtitle = settings?.email?.trim() || "Local workspace · Free plan";
  const initials = getInitials(settings?.fullName, "C");

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (userRef.current && !userRef.current.contains(target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#142A21] text-white">
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-white/10 px-4">
        <Link
          href="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-3 overflow-hidden transition hover:opacity-85"
          title="ColdMail home"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B9F1D1] text-[#173D30]">
            <Mail size={20} />
          </div>
          {(isMobile || !collapsed) && (
            <span className="text-xl font-bold tracking-tight whitespace-nowrap">
              ColdMail<span className="text-[#B9F1D1]">.</span>
            </span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-gray-300 hover:bg-white/10 hover:text-white"
          >
            <X size={19} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white md:inline-flex"
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        )}
      </div>

      {(isMobile || !collapsed) && (
        <div className="px-5 pb-2 pt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#7D9A8B]">
            Workspace
          </p>
        </div>
      )}

      <Suspense
        fallback={<div className="flex-1 px-3 py-2" aria-hidden="true" />}
      >
        <SidebarNavLinks
          collapsed={collapsed}
          isMobile={isMobile}
          onNavigate={() => {
            if (isMobile) setMobileOpen(false);
          }}
        />
      </Suspense>

      <div className="shrink-0 px-3 pb-4">
        <div
          className={cn(
            "mt-2 flex items-center gap-3 border-t border-white/10 px-2 pt-3",
            !isMobile && collapsed && "justify-center px-0"
          )}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#B9F1D1] text-sm font-bold text-[#173D30]">
            {initials}
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#9AB3A5]">
                {displaySubtitle}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7F5] text-[#14241E]">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 transition-all duration-200 md:block",
          collapsed ? "w-[74px]" : "w-[248px]"
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#0D1E16]/55 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE6] bg-white/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-[#173D30] hover:bg-[#EAF5ED] md:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[#7D8E84]">
                {breadcrumb}
              </p>
              <h1 className="truncate text-lg font-bold tracking-tight text-[#14241E]">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {actions && (
              <div className="flex items-center gap-2">{actions}</div>
            )}

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNowMs(Date.now());
                  setShowNotifications((prev) => !prev);
                  setShowUserMenu(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#53645A] transition hover:bg-[#EAF5ED] hover:text-[#173D30]"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#245B3D] px-1 text-[10px] font-bold text-[#B9F1D1]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="animate-fade-in absolute right-0 top-11 z-40 w-[310px] max-w-[90vw] overflow-hidden rounded-2xl border border-[#E5ECE6] bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#EDF2EE] px-4 py-3">
                    <h3 className="text-sm font-bold text-[#14241E]">
                      Notifications
                    </h3>
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      disabled={unreadCount === 0}
                      className="text-xs font-semibold text-[#32724C] hover:text-[#173D30] disabled:opacity-40"
                    >
                      Mark all read
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {safeActivities.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[#7D8E84]">
                        No notifications yet.
                      </p>
                    ) : (
                      safeActivities.slice(0, 8).map((item) => {
                        const isRead = readSet.has(String(item.id));
                        return (
                          <button
                            key={String(item.id)}
                            type="button"
                            onClick={() => markNotificationRead(item.id)}
                            className={cn(
                              "block w-full border-b border-[#F1F5F2] px-4 py-3 text-left transition last:border-0 hover:bg-[#F7FAF8]",
                              !isRead && "bg-[#F0F8F3]"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-semibold text-[#173D30]">
                                {item.title}
                              </p>
                              {!isRead && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[#3E9965]" />
                              )}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-[#66786E]">
                              {item.description}
                            </p>
                            <p className="mt-1.5 text-[11px] text-[#8B9C92]">
                              {nowMs > 0
                                ? formatRelativeTime(item.createdAt, nowMs)
                                : "Recent"}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="border-t border-[#EDF2EE] p-2.5 text-center">
                    <Link
                      href="/activity"
                      onClick={() => setShowNotifications(false)}
                      className="text-xs font-semibold text-[#32724C] hover:text-[#173D30]"
                    >
                      View all activity →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden h-7 w-px bg-[#E5ECE6] sm:block" />

            {/* User menu */}
            <div className="relative" ref={userRef}>
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu((prev) => !prev);
                  setShowNotifications(false);
                }}
                aria-label="Account menu"
                className="flex items-center gap-2 rounded-lg p-1 pr-2 transition hover:bg-[#F2F6F3]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DDF2E3] text-xs font-bold text-[#173D30]">
                  {initials}
                </div>
                <ChevronDown size={14} className="hidden text-[#7D8E84] sm:block" />
              </button>

              {showUserMenu && (
                <div className="animate-fade-in absolute right-0 top-11 z-40 w-56 overflow-hidden rounded-xl border border-[#E5ECE6] bg-white py-1.5 shadow-xl">
                  <div className="border-b border-[#EDF2EE] px-4 py-2.5">
                    <p className="truncate text-sm font-semibold text-[#14241E]">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-[#7D8E84]">
                      {displaySubtitle}
                    </p>
                  </div>
                  <Link
                    href="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#354B3E] hover:bg-[#F2F7F4]"
                  >
                    <Settings size={15} /> Settings
                  </Link>
                  <Link
                    href="/support"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#354B3E] hover:bg-[#F2F7F4]"
                  >
                    <HelpCircle size={15} /> Help &amp; Support
                  </Link>
                  <Link
                    href="/"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 border-t border-[#EDF2EE] px-4 py-2 text-xs font-medium text-[#354B3E] hover:bg-[#F2F7F4]"
                  >
                    <ExternalLink size={15} /> Marketing Site
                  </Link>
                  {supabaseConfigured ? (
                    <button
                      type="button"
                      onClick={async () => {
                        setShowUserMenu(false);
                        const supabase = createSupabaseBrowserClient();
                        await supabase?.auth.signOut();
                        router.push("/login");
                        router.refresh();
                      }}
                      className="flex w-full items-center gap-2.5 border-t border-[#EDF2EE] px-4 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 border-t border-[#EDF2EE] px-4 py-2 text-xs font-medium text-[#173D30] hover:bg-[#F2F7F4]"
                    >
                      <LogIn size={15} /> Sign in
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          {description && (
            <p className="mb-6 text-sm text-[#66786E]">{description}</p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
