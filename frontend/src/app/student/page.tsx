"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Hotbar, HotbarItem } from "@/components/ui/Hotbar";
import { BlockPanel } from "@/components/ui/BlockPanel";
import { BlockButton } from "@/components/ui/BlockButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PixelAvatar } from "@/components/ui/PixelAvatar";
import { ToastMessage } from "@/components/ui/Toast";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DigitalTwinApi } from "@/services/api";
import { AuthService } from "@/services/auth";
import { API_BASE } from "@/services/config";
import { CampusEntity, Incident } from "@/types/digital-twin";

const CATEGORIES = [
  "Lab",
  "Classroom",
  "Electrical",
  "Network",
  "Water",
  "Equipment",
  "Safety",
];

const HOTBAR_ITEMS: HotbarItem[] = [
  { id: "report", label: "Report", icon: "phone" },
  { id: "my-reports", label: "My reports", icon: "book" },
  { id: "alerts", label: "Alerts", icon: "bell" },
  { id: "profile", label: "Profile", icon: "user" },
];

export default function StudentDashboardPage() {
  const [activeTab, setActiveTab] = useState("report");
  const [entities, setEntities] = useState<CampusEntity[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Form state
  const [selectedEntityId, setSelectedEntityId] = useState("");
  const [category, setCategory] = useState("Lab");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addToast = useCallback((title: string, message: string, tone: ToastMessage["tone"] = "emerald") => {
    setToasts((prev) => [...prev, { id: String(Date.now()), title, message, tone }]);
  }, []);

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
      setError(err?.message || "Failed to load campus data");
    } finally {
      setLoading(false);
    }
  }, [selectedEntityId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitReport = async (e: React.FormEvent) => {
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
        // Field names come from the backend schema: root_entity_id + priority.
        body: JSON.stringify({
          title: `${category} issue at ${selectedEntityId || "Campus"}`,
          description: description.trim(),
          root_entity_id: selectedEntityId,
          priority: "HIGH",
          source_type: "STUDENT_REPORTED",
          metadata_json: { category: category.toUpperCase(), via: "student-portal" },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      setDescription("");
      addToast("Achievement unlocked!", "Report sent to TwinCraft Command.");
      await loadData();
      setActiveTab("my-reports");
    } catch (err: any) {
      addToast("Signal Failed", err?.message || "Could not submit report", "red");
    } finally {
      setSubmitting(false);
    }
  };

  const session = AuthService.getSession();
  const openCritical = incidents.filter(
    (i) => i.severity === "CRITICAL" && !["RESOLVED", "CLOSED", "VERIFIED"].includes(String(i.status))
  ).length;

  return (
    <AppShell
      campusHealth={10 - openCritical}
      toasts={toasts}
      onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
    >
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display-pixel text-[32px] leading-none">
              Student Portal
            </h1>
            <p className="font-pixel text-[18px] text-[var(--mute)]">
              Report hazards &amp; track campus repairs
            </p>
          </div>
          <Hotbar items={HOTBAR_ITEMS} activeId={activeTab} onSelect={setActiveTab} />
        </div>

        {error && <ErrorState message={error} onRetry={loadData} />}

        {activeTab === "report" && (
          <BlockPanel animate>
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2">
                New Hazard Report
              </h2>

              <div>
                <label className="block font-pixel text-[19px] mb-1">
                  1. Pick Location
                </label>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="w-full p-2.5 bg-[var(--band)] border-[3px] border-[var(--line)] font-pixel text-[19px] focus-visible:outline-[3px] focus-visible:outline-[var(--gold)]"
                >
                  {entities.length === 0 && <option value="">Loading locations...</option>}
                  {entities.map((ent) => (
                    <option key={ent.entity_id} value={ent.entity_id}>
                      {ent.name} ({ent.entity_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-pixel text-[19px] mb-1.5">
                  2. Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 font-pixel text-[18px] border-2 cursor-pointer ${
                        category === cat
                          ? "bg-[var(--gold)] text-[#1f1a12] border-[#6b4d00]"
                          : "bg-[var(--band)] text-[var(--ink)] border-[var(--line)]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-pixel text-[19px] mb-1">
                  3. What happened?
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue (e.g., Power outage in Lab 2, projector flickering)..."
                  className="w-full p-3 bg-[var(--band)] border-[3px] border-[var(--line)] text-sm focus-visible:outline-[3px] focus-visible:outline-[var(--gold)]"
                />
              </div>

              <BlockButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                <PixelIcon name="torch" size={22} />
                {submitting ? "Sending..." : "Send report"}
              </BlockButton>
            </form>
          </BlockPanel>
        )}

        {activeTab === "my-reports" && (
          <div className="space-y-3">
            {loading ? (
              <LoadingState />
            ) : incidents.length === 0 ? (
              <EmptyState message="No reports yet" hint="Submit a report from tab 1." />
            ) : (
              incidents.map((inc) => {
                const isOpen = expandedId === inc.incident_id;
                return (
                  <BlockPanel key={inc.incident_id} animate className="space-y-2">
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                      onClick={() => setExpandedId(isOpen ? null : inc.incident_id)}
                    >
                      <div>
                        <div className="font-pixel text-[21px] leading-tight">
                          {inc.title}
                        </div>
                        <div className="text-xs text-[var(--mute)]">
                          {inc.incident_id} • {(inc as any).source_entity_id || (inc as any).entity_id || "Campus"}
                        </div>
                      </div>
                      <StatusBadge status={inc.status} />
                    </div>
                    {isOpen && (
                      <div className="pt-2 mt-2 border-t-2 border-[var(--line)] text-sm space-y-1">
                        <p>{inc.description}</p>
                        <div className="font-pixel text-[17px] text-[var(--cyan)]">
                          Status: {inc.status} • Severity: {inc.severity}
                        </div>
                      </div>
                    )}
                  </BlockPanel>
                );
              })
            )}
          </div>
        )}

        {activeTab === "alerts" && (
          <EmptyState
            message="All caught up!"
            hint="Use the bell icon in the top bar for live campus alerts."
          />
        )}

        {activeTab === "profile" && session && (
          <BlockPanel animate className="flex items-center gap-4">
            <PixelAvatar userId={session.user.user_id} size={64} />
            <div>
              <div className="font-pixel text-[26px]">{session.user.full_name}</div>
              <div className="font-pixel text-[19px] text-[var(--gold)]">
                {session.user.role} • {session.user.department}
              </div>
              <div className="text-xs text-[var(--mute)] mt-1">
                ID: {session.user.user_id}
              </div>
            </div>
          </BlockPanel>
        )}
      </div>
    </AppShell>
  );
}
