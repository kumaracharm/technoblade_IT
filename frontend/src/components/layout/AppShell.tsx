"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthService, AuthSession } from "@/services/auth";
import { DigitalTwinApi } from "@/services/api";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PixelAvatar } from "@/components/ui/PixelAvatar";
import { Hearts } from "@/components/ui/Hearts";
import { BlockButton } from "@/components/ui/BlockButton";
import { BlockPanel } from "@/components/ui/BlockPanel";
import { Incident } from "@/types/digital-twin";
import { newestFirst, relTime, rootId } from "@/lib/incidentFormat";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";

interface AppShellProps {
  children: React.ReactNode;
  campusHealth?: number;
  toasts?: ToastMessage[];
  onDismissToast?: (id: string) => void;
  incidents?: Incident[]; // pages that already poll pass theirs; others get a one-time fetch
  entityNames?: Record<string, string>;
  onSelectIncident?: (inc: Incident) => void;
}

export function AppShell({
  children,
  campusHealth = 10,
  toasts = [],
  onDismissToast = () => {},
  incidents,
  entityNames = {},
  onSelectIncident,
}: AppShellProps) {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isDark, setIsDark] = useState(true);
  const [showAlerts, setShowAlerts] = useState(false);
  const [fetched, setFetched] = useState<Incident[]>([]);
  // Open incidents only (closed/rejected ones are history, not alerts), newest first.
  const alerts = newestFirst(incidents ?? fetched)
    .filter((i, n, a) => a.findIndex((x) => x.incident_id === i.incident_id) === n)
    .filter((a) => !['RESOLVED', 'CLOSED', 'REJECTED', 'VERIFIED', 'CANCELLED', 'DUPLICATE'].includes(String(a.status)))
    .slice(0, 30);

  useEffect(() => {
    const s = AuthService.getSession();
    if (!s) {
      router.replace("/");
      return;
    }
    setSession(s);

    if (!incidents) {
      // Pages that don't pass incidents still get live alerts: poll every 5s.
      const load = () => DigitalTwinApi.getIncidents().then(setFetched).catch(() => {});
      load();
      const t = setInterval(load, 5000);
      return () => clearInterval(t);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const toggleTheme = () => {
    const html = document.documentElement;
    if (isDark) {
      html.classList.remove("dark");
      html.classList.add("light");
      setIsDark(false);
    } else {
      html.classList.remove("light");
      html.classList.add("dark");
      setIsDark(true);
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    router.replace("/");
  };

  const unreadCount = alerts.length;

  return (
    <div className="min-h-screen flex flex-col bg-pixel-grid text-[var(--ink)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[var(--panel)] border-b-[3px] border-[var(--line)] px-3 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <PixelIcon name="grass" size={30} />
            <div>
              <div className="font-display-pixel text-[24px] sm:text-[28px] leading-none tracking-tight text-[var(--ink)]">
                TwinCraft
              </div>
              <div className="font-pixel text-[16px] text-[var(--mute)] leading-none mt-0.5 hidden sm:block">
                Technoblade Institution of Technology
              </div>
            </div>
          </div>

          {/* Center: Campus Health Hearts */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[var(--band)] block-bevel-sm">
            <span className="font-pixel text-[17px] text-[var(--mute)]">HEALTH</span>
            <Hearts health={campusHealth} />
          </div>

          {/* Right: Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications Bell */}
            <div className="relative">
              <BlockButton
                size="sm"
                variant="neutral"
                onClick={() => setShowAlerts((v) => !v)}
                aria-label={`Notifications (${unreadCount} unread)`}
              >
                <PixelIcon name="bell" size={18} />
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 bg-[var(--red)] text-[#f1f1ea] font-pixel text-[16px] leading-none">
                    {unreadCount}
                  </span>
                )}
              </BlockButton>

              {showAlerts && (
                <BlockPanel
                  animate
                  className="absolute right-0 mt-2 w-80 max-w-[90vw] z-50 shadow-xl"
                >
                  <div className="flex items-center justify-between border-b-2 border-[var(--line)] pb-2 mb-2">
                    <span className="font-pixel text-[20px]">Alerts</span>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="font-pixel text-[18px] text-[var(--mute)] py-4 text-center">
                      No alerts
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-64 overflow-y-auto">
                      {alerts.map((a) => (
                        <li key={a.incident_id}>
                          <button
                            type="button"
                            onClick={() => { setShowAlerts(false); onSelectIncident?.(a); }}
                            className="w-full text-left p-2 border-2 border-[var(--line)] hover:border-[var(--gold)] cursor-pointer"
                          >
                            <div className="font-pixel text-[18px] leading-tight truncate">{a.title}</div>
                            <div className="text-xs text-[var(--mute)] truncate">
                              {[entityNames[rootId(a)], rootId(a), a.severity, a.status, relTime(a.created_at)].filter(Boolean).join(" \u00B7 ")}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </BlockPanel>
              )}
            </div>

            {/* Theme Toggle */}
            <BlockButton
              size="sm"
              variant="neutral"
              onClick={toggleTheme}
              aria-label="Toggle light/dark mode"
              title="Toggle day/night mode"
            >
              <PixelIcon name={isDark ? "sun" : "moon"} size={18} />
            </BlockButton>

            {/* User Badge */}
            {session && (
              <div className="flex items-center gap-2 pl-2 border-l-2 border-[var(--line)]">
                <PixelAvatar userId={session.user.user_id} size={32} />
                <div className="hidden sm:block leading-tight">
                  <div className="font-pixel text-[18px]">{session.user.full_name}</div>
                  <div className="font-pixel text-[16px] text-[var(--gold)]">
                    {session.user.role}
                  </div>
                </div>
                <BlockButton
                  size="sm"
                  variant="danger"
                  onClick={handleLogout}
                  aria-label="Log out"
                  title="Log out"
                >
                  <PixelIcon name="logout" size={18} />
                </BlockButton>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-3 sm:p-6">
        {children}
      </main>

      <ToastContainer toasts={toasts} onDismiss={onDismissToast} />
    </div>
  );
}
