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
import { TwinReportSection } from "@/components/twin3d/TwinReportSection";
import { DigitalTwinApi } from "@/services/api";
import { AuthService } from "@/services/auth";
import { useRoleGuard } from "@/lib/roleGuard";
import { CampusEntity, Incident } from "@/types/digital-twin";

const HOTBAR_ITEMS: HotbarItem[] = [
  { id: "affected", label: "My classes affected", icon: "book" },
  { id: "report", label: "Report", icon: "phone" },
  { id: "mine", label: "My reports", icon: "bell" },
];

export default function FacultyDashboardPage() {
  const allowed = useRoleGuard("HOD_ACADEMIC");
  const [activeTab, setActiveTab] = useState("affected");
  const [entities, setEntities] = useState<CampusEntity[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [impact, setImpact] = useState<Record<string, any[]>>({});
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
      const open = incs.filter((i) => !["RESOLVED", "CLOSED", "VERIFIED", "REJECTED", "DUPLICATE"].includes(i.status));
      const analyses = await Promise.all(open.map((i) => DigitalTwinApi.getIncidentAnalysis(i.incident_id)));
      setImpact(Object.fromEntries(open.map((i, k) => [i.incident_id, analyses[k]?.impact_analysis?.affected_entities ?? []])));
      if (ents.length > 0) setSelectedEntityId((cur) => cur || ents[0].entity_id);
    } catch (err: any) {
      setError(err?.message || "Failed to load faculty data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) loadData();
  }, [allowed, loadData]);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !selectedEntityId) return;
    setSubmitting(true);
    try {
      await DigitalTwinApi.createIncident({
        title: `Academic disruption at ${selectedEntityId}`,
        description: description.trim(),
        root_entity_id: selectedEntityId,
        priority: "HIGH",
        source_type: "REPORTED",
      });
      setDescription("");
      setToasts((p) => [
        ...p,
        { id: String(Date.now()), title: "Achievement unlocked!", message: "Faculty report logged." },
      ]);
      await loadData();
      setActiveTab("mine");
    } catch (err: any) {
      setToasts((p) => [
        ...p,
        { id: String(Date.now()), title: "Error", message: err?.message || "Failed", tone: "red" },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  const me = AuthService.getSession()?.user.user_id;
  const mine = incidents.filter((i) => i.reported_by_user_id === me);
  const openIncidents = incidents.filter(
    (i) => !["RESOLVED", "CLOSED", "VERIFIED", "REJECTED", "DUPLICATE"].includes(i.status)
  );

  if (!allowed) return null;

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

        <TwinReportSection />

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
                  <div className="p-2 bg-[var(--band)] border-2 border-[var(--line)] font-pixel text-[18px] space-y-1">
                    <div>Origin: {inc.root_entity_id}</div>
                    {(impact[inc.incident_id] ?? []).length === 0 ? (
                      <div className="text-[var(--mute)]">No downstream impact analysed yet.</div>
                    ) : (
                      impact[inc.incident_id].map((a: any) => (
                        <div key={a.affected_entity_id} className="flex flex-wrap justify-between gap-2">
                          <span>{entities.find((e) => e.entity_id === a.affected_entity_id)?.name || a.affected_entity_id}</span>
                          <span className="text-[var(--gold)]">{a.resulting_impact_state}</span>
                        </div>
                      ))
                    )}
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

        {activeTab === "mine" && (
          <div className="space-y-3">
            {loading ? (
              <LoadingState />
            ) : mine.length === 0 ? (
              <EmptyState message="No reports yet" hint="Submit one from the Report tab." />
            ) : (
              mine.map((inc) => (
                <BlockPanel key={inc.incident_id} animate className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-pixel text-[21px]">{inc.title}</div>
                    <StatusBadge status={inc.status} />
                  </div>
                  <div className="text-xs text-[var(--mute)]">
                    {inc.incident_id} • {inc.root_entity_id} • Priority: {inc.priority}
                  </div>
                  <p className="text-sm">{inc.description}</p>
                </BlockPanel>
              ))
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
