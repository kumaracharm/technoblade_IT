"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Hotbar, HotbarItem } from "@/components/ui/Hotbar";
import { BlockPanel } from "@/components/ui/BlockPanel";
import { BlockButton } from "@/components/ui/BlockButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ToastMessage } from "@/components/ui/Toast";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DigitalTwinApi } from "@/services/api";
import { AuthService } from "@/services/auth";
import { API_BASE } from "@/services/config";
import { CampusEntity, Incident } from "@/types/digital-twin";

const HOTBAR_ITEMS: HotbarItem[] = [
  { id: "affected", label: "My classes affected", icon: "book" },
  { id: "report", label: "Report", icon: "phone" },
  { id: "alerts", label: "Alerts", icon: "bell" },
];

export default function FacultyDashboardPage() {
  const [activeTab, setActiveTab] = useState("affected");
  const [entities, setEntities] = useState<CampusEntity[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [selectedEntityId, setSelectedEntityId] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ents, incs] = await Promise.all([
        DigitalTwinApi.getEntities(),
        DigitalTwinApi.getIncidents(),
      ]);
      setEntities(ents);
      setIncidents(incs);
      if (ents.length > 0 && !selectedEntityId) {
        setSelectedEntityId(ents[0].entity_id);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load faculty data");
    } finally {
      setLoading(false);
    }
  }, [selectedEntityId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    setSubmitting(true);
    try {
      const session = AuthService.getSession();
      const res = await fetch(`${API_BASE}/incidents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify({
          title: `Academic disruption at ${selectedEntityId || "Campus"}`,
          description: description.trim(),
          severity: "HIGH",
          source_entity_id: selectedEntityId || undefined,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setDescription("");
      setToasts((p) => [
        ...p,
        { id: String(Date.now()), title: "Achievement unlocked!", message: "Faculty report logged." },
      ]);
      await loadData();
      setActiveTab("affected");
    } catch (err: any) {
      setToasts((p) => [
        ...p,
        { id: String(Date.now()), title: "Error", message: err?.message || "Failed", tone: "red" },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  const openIncidents = incidents.filter(
    (i) => !["RESOLVED", "CLOSED", "VERIFIED"].includes(String(i.status))
  );

  return (
    <AppShell
      campusHealth={10 - openIncidents.filter((i) => i.severity === "CRITICAL").length}
      toasts={toasts}
      onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
    >
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display-pixel text-[32px] leading-none">
              Faculty Portal
            </h1>
            <p className="font-pixel text-[18px] text-[var(--mute)]">
              Affected classes, room relocations &amp; reports
            </p>
          </div>
          <Hotbar items={HOTBAR_ITEMS} activeId={activeTab} onSelect={setActiveTab} />
        </div>

        {error && <ErrorState message={error} onRetry={loadData} />}

        {activeTab === "affected" && (
          <div className="space-y-3">
            {loading ? (
              <LoadingState />
            ) : openIncidents.length === 0 ? (
              <EmptyState
                message="All classes running normally"
                hint="No active incidents are affecting scheduled rooms."
              />
            ) : (
              openIncidents.map((inc) => (
                <BlockPanel key={inc.incident_id} animate className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-pixel text-[22px]">{inc.title}</div>
                    <StatusBadge status={inc.status} />
                  </div>
                  <p className="text-sm text-[var(--mute)]">{inc.description}</p>
                  <div className="p-2 bg-[var(--band)] border-2 border-[var(--line)] flex flex-wrap items-center justify-between gap-2 font-pixel text-[18px]">
                    <span>Affected Room: {(inc as any).source_entity_id || (inc as any).entity_id || "TBD"}</span>
                    <span className="text-[var(--emerald)]">
                      Relocation: Pending / Auto-assigned
                    </span>
                  </div>
                </BlockPanel>
              ))
            )}
          </div>
        )}

        {activeTab === "report" && (
          <BlockPanel animate>
            <form onSubmit={handleReport} className="space-y-4">
              <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2">
                Report Classroom / Lab Issue
              </h2>
              <select
                value={selectedEntityId}
                onChange={(e) => setSelectedEntityId(e.target.value)}
                className="w-full p-2.5 bg-[var(--band)] border-[3px] border-[var(--line)] font-pixel text-[19px]"
              >
                {entities.map((ent) => (
                  <option key={ent.entity_id} value={ent.entity_id}>
                    {ent.name} ({ent.entity_id})
                  </option>
                ))}
              </select>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the disruption to your class..."
                className="w-full p-3 bg-[var(--band)] border-[3px] border-[var(--line)] text-sm"
              />
              <BlockButton type="submit" variant="primary" size="lg" disabled={submitting}>
                <PixelIcon name="torch" size={20} />
                {submitting ? "Sending..." : "Send report"}
              </BlockButton>
            </form>
          </BlockPanel>
        )}

        {activeTab === "alerts" && (
          <EmptyState
            message="No unread faculty alerts"
            hint="Check the bell icon in the top bar for live updates."
          />
        )}
      </div>
    </AppShell>
  );
}
