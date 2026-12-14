"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthService, DEMO_ACCOUNTS, DemoAccountMeta, DemoRole } from "@/services/auth";
import { API_BASE } from "@/services/config";
import { BlockPanel } from "@/components/ui/BlockPanel";
import { BlockButton } from "@/components/ui/BlockButton";
import { PixelIcon, PixelIconName } from "@/components/ui/PixelIcon";
import { PixelAvatar } from "@/components/ui/PixelAvatar";

function getDashboardRoute(role: DemoRole): string {
  switch (role) {
    case "STUDENT":
      return "/student";
    case "HOD_ACADEMIC":
      return "/faculty";
    case "TECHNICIAN":
      return "/worker";
    case "SUPER_ADMIN":
    case "FACILITY_MANAGER":
    default:
      return "/admin";
  }
}

const ROLE_ICONS: Record<DemoRole, PixelIconName> = {
  STUDENT: "phone",
  HOD_ACADEMIC: "book",
  TECHNICIAN: "pickaxe",
  FACILITY_MANAGER: "wrench",
  SUPER_ADMIN: "seal",
};

export default function LoginPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<DemoAccountMeta>(DEMO_ACCOUNTS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const existing = AuthService.getSession();
    if (existing?.user?.role) {
      router.replace(getDashboardRoute(existing.user.role));
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const userIdMap: Record<DemoRole, string> = {
      SUPER_ADMIN: "USR-SUPER-ADMIN",
      FACILITY_MANAGER: "USR-FACILITY-MGR",
      HOD_ACADEMIC: "USR-HOD-CS",
      TECHNICIAN: "USR-TECH-01",
      STUDENT: "USR-STU-01",
    };

    try {
      const res = await fetch(`${API_BASE}/auth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userIdMap[selected.role],
          role: selected.role,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        AuthService.saveExternalSession({
          token: data.access_token || data.token || `demo-${selected.role}`,
          user: {
            user_id: data.user_id || userIdMap[selected.role],
            username: selected.username,
            full_name: selected.fullName,
            role: selected.role,
            department: selected.department,
            permissions: selected.capabilities,
          },
          expiresAt: Date.now() + 8 * 60 * 60 * 1000,
        });
        router.push(getDashboardRoute(selected.role));
        return;
      }
      throw new Error(`Auth returned ${res.status}`);
    } catch {
      // Fallback to local session if backend is offline
      AuthService.saveExternalSession({
        token: `offline-demo-${selected.role}`,
        user: {
          user_id: userIdMap[selected.role],
          username: selected.username,
          full_name: selected.fullName,
          role: selected.role,
          department: selected.department,
          permissions: selected.capabilities,
        },
        expiresAt: Date.now() + 8 * 60 * 60 * 1000,
      });
      router.push(getDashboardRoute(selected.role));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-pixel-grid flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl space-y-6">
        {/* Title Banner */}
        <BlockPanel animate className="text-center py-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <PixelIcon name="grass" size={40} />
            <h1 className="font-display-pixel text-[40px] sm:text-[52px] leading-none tracking-tight">
              TwinCraft
            </h1>
          </div>
          <p className="font-pixel text-[22px] text-[var(--gold)]">
            Technoblade Institution of Technology
          </p>
          <p className="text-sm text-[var(--mute)] mt-1 max-w-xl mx-auto">
            Cyber-Physical Digital Twin &amp; Campus Resilience Command
          </p>
        </BlockPanel>

        {/* Main Login Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Role Selector */}
          <BlockPanel animate className="lg:col-span-3 space-y-3">
            <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2">
              1. Choose Your Role
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const isSelected = selected.role === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => setSelected(acc)}
                    className={`text-left p-3 border-[3px] cursor-pointer transition-transform duration-75 active:translate-y-[1px] focus-visible:outline-[3px] focus-visible:outline-[var(--gold)] ${
                      isSelected
                        ? "bg-[var(--band)] border-[var(--gold)]"
                        : "bg-[var(--panel)] border-[var(--line)] hover:border-[var(--ink)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <PixelAvatar userId={acc.username} size={32} />
                      <div className="min-w-0">
                        <div className="font-pixel text-[20px] leading-tight truncate">
                          {acc.roleTitle}
                        </div>
                        <div className="text-xs text-[var(--mute)] truncate">
                          {acc.fullName}
                        </div>
                      </div>
                      <div className="ml-auto shrink-0">
                        <PixelIcon name={ROLE_ICONS[acc.role]} size={20} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </BlockPanel>

          {/* Selected Role Briefing & Enter */}
          <BlockPanel animate tone="band" className="lg:col-span-2 flex flex-col justify-between gap-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="flex items-center gap-3 border-b-2 border-[var(--line)] pb-3">
                <PixelAvatar userId={selected.username} size={44} />
                <div>
                  <div className="font-pixel text-[24px] leading-none">
                    {selected.fullName}
                  </div>
                  <div className="font-pixel text-[18px] text-[var(--gold)]">
                    {selected.roleTitle}
                  </div>
                </div>
              </div>

              <p className="text-sm text-[var(--ink)]">{selected.description}</p>

              <ul className="space-y-1.5 text-xs text-[var(--mute)]">
                {selected.capabilities.slice(0, 3).map((cap, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <PixelIcon name="check" size={14} className="shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>

              {error && (
                <div className="p-2 border-2 border-[var(--red)] text-[var(--red)] font-pixel text-[18px]">
                  {error}
                </div>
              )}

              <BlockButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                <PixelIcon name="gate" size={22} />
                {isLoading ? "Entering..." : `Enter as ${selected.roleTitle}`}
              </BlockButton>
            </form>
          </BlockPanel>
        </div>

        {/* Visual Flow Guide */}
        <BlockPanel animate className="py-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            {[
              { icon: "phone" as PixelIconName, step: "1. Report", desc: "Student/Faculty logs hazard" },
              { icon: "torch" as PixelIconName, step: "2. Analyze", desc: "TwinCraft maps cascade" },
              { icon: "seal" as PixelIconName, step: "3. Approve", desc: "Admin authorizes recovery" },
              { icon: "pickaxe" as PixelIconName, step: "4. Resolve", desc: "Worker completes task" },
            ].map((item) => (
              <div key={item.step} className="flex flex-col items-center gap-1 p-2 bg-[var(--band)] border-2 border-[var(--line)]">
                <PixelIcon name={item.icon} size={22} />
                <div className="font-pixel text-[19px]">{item.step}</div>
                <div className="text-xs text-[var(--mute)]">{item.desc}</div>
              </div>
            ))}
          </div>
        </BlockPanel>
      </div>
    </div>
  );
}
