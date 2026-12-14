"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AppShell } from "@/components/layout/AppShell";
import { Hotbar, HotbarItem } from "@/components/ui/Hotbar";
import { BlockPanel } from "@/components/ui/BlockPanel";
import { BlockButton } from "@/components/ui/BlockButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Hearts } from "@/components/ui/Hearts";
import { XpBar } from "@/components/ui/XpBar";
import { LiveSensors } from "@/components/ui/LiveSensors";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ToastMessage } from "@/components/ui/Toast";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DigitalTwinApi } from "@/services/api";
import { AuthService } from "@/services/auth";
import { API_BASE } from "@/services/config";
import { CampusEntity, Incident, WorkOrder } from "@/types/digital-twin";

import { newestFirst, relTime, resolveRoomEntity, rootId } from "@/lib/incidentFormat";

import type { EntityStatus } from "@/components/twin3d/CampusTwin";

const CampusTwin = dynamic(
  () => import("@/components/twin3d/CampusTwin").then((m) => m.CampusTwin),
  { ssr: false, loading: () => <LoadingState label="Loading 3D Campus Twin..." /> }
);

const HOTBAR_ITEMS: HotbarItem[] = [
  { id: "overview", label: "Overview", icon: "grass" },
  { id: "incidents", label: "Incidents", icon: "torch" },
  { id: "twin", label: "Twin", icon: "map" },
  { id: "approvals", label: "Approvals", icon: "seal" },
  { id: "tasks", label: "Tasks", icon: "pickaxe" },
  { id: "audit", label: "Audit", icon: "book" },
];

const sev = (i: Incident): string => String(i.severity || i.priority || "");
const CLOSED = ["RESOLVED", "CLOSED", "REJECTED", "DUPLICATE", "VERIFIED", "COMPLETED", "CANCELLED"];
const fmtTime = (iso?: string) => (iso ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + "Z").toLocaleString() : "");

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [entities, setEntities] = useState<CampusEntity[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [twinMode, setTwinMode] = useState<"3d" | "wire">("3d");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const seenIds = useRef<Set<string> | null>(null); // null until the first load, so old incidents don't toast
  const twinRef = useRef<HTMLDivElement>(null);

  const addToast = useCallback(
    (title: string, message: string, tone: ToastMessage["tone"] = "emerald", id = String(Date.now())) => {
      setToasts((p) => (p.some((t) => t.id === id) ? p : [...p, { id, title, message, tone }]));
    },
    []
  );

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [rawIncs, wos, ents] = await Promise.all([
        DigitalTwinApi.getIncidents(),
        DigitalTwinApi.getWorkOrders(),
        DigitalTwinApi.getEntities(),
      ]);
      const incs = newestFirst(rawIncs);
      if (seenIds.current) {
        for (const i of incs) {
          if (!seenIds.current.has(i.incident_id)) {
            addToast("\u26A0 " + i.title.split(":")[0], `${rootId(i)} · ${sev(i)}`, "red", i.incident_id);
          }
        }
      }
      seenIds.current = new Set(incs.map((i) => i.incident_id));
      setError(null);
      setIncidents(incs);
      setWorkOrders(wos);
      setEntities(ents);
      // keep selection across polls, refreshing it with the latest data
      setSelectedIncident((cur) => incs.find((i) => i.incident_id === cur?.incident_id) ?? cur ?? incs[0] ?? null);

      // Fetch audit logs
      const session = AuthService.getSession();
      const auditRes = await fetch(`${API_BASE}/audit`, {
        headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
      });
      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setAuditLogs(Array.isArray(auditData) ? auditData : auditData.logs || []);
      }
    } catch (err: any) {
      if (!silent) setError(err?.message || "Failed to load command data");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    const role = AuthService.getSession()?.user.role;
    if (role && !["SUPER_ADMIN", "FACILITY_MANAGER", "HOD_ACADEMIC"].includes(role)) {
      setError(`Role ${role} cannot use Admin Command (approvals need SUPER_ADMIN, FACILITY_MANAGER or HOD_ACADEMIC).`);
    }
    loadAll();
    const t = setInterval(() => loadAll(true), 5000); // live sensor incidents appear without reload
    return () => clearInterval(t);
  }, [loadAll]);

  const selectIncident = (inc: Incident) => {
    setSelectedIncident(inc);
    setSelectedEntityId(resolveRoomEntity(rootId(inc), entities));
    setActiveTab("twin");
    setTimeout(() => twinRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  const incMeta = (inc: Incident) =>
    [entities.find((e) => e.entity_id === rootId(inc))?.name, rootId(inc), sev(inc), relTime(inc.created_at)]
      .filter(Boolean)
      .join(" · ");

  const [busy, setBusy] = useState<string | null>(null);

  const handleAnalyze = async (ids: string | string[]) => {
    if (busy) return;
    const list = Array.isArray(ids) ? ids : [ids];
    setBusy(list[0]);
    let ok = 0;
    try {
      for (const id of list) {
        await DigitalTwinApi.analyzeIncident(id);
        ok++;
      }
      addToast("Analysis Complete", `Cascade & recovery computed for ${list.length > 1 ? `${ok} incidents` : list[0]}. Review it under the approval list.`);
    } catch (err: any) {
      addToast("Analysis Failed", err?.message || "Could not analyze", "red");
    } finally {
      setBusy(null);
      await loadAll(true); // refresh even on partial failure; keeps the open panel
    }
  };

  const handleDecision = async (incidentId: string, decision: "approve" | "reject") => {
    if (busy) return;
    setBusy(incidentId);
    try {
      await DigitalTwinApi.approveRecommendation(
        incidentId,
        decision === "approve" ? "APPROVE" : "REJECT",
        undefined,
        decision === "reject" ? rejectReason || "Rejected by Admin" : "Approved by Admin"
      );
      setShowRejectInput(null);
      setRejectReason("");
      addToast(
        decision === "approve" ? "Plan approved" : "Plan rejected",
        decision === "approve"
          ? `Recovery plan approved for ${incidentId}. Work order created; see the Tasks tab.`
          : `Incident ${incidentId} rejected.`,
        decision === "approve" ? "emerald" : "red"
      );
      await loadAll(true);
    } catch (err: any) {
      addToast("Decision Failed", err?.message || "Could not submit decision", "red");
      await loadAll(true); // status may have changed under us (409)
    } finally {
      setBusy(null);
    }
  };

  // Technician finished: admin confirms the fix, which closes the incident and restores the entity.
  const handleVerify = async (incidentId: string) => {
    if (busy) return;
    setBusy(incidentId);
    try {
      await DigitalTwinApi.verifyResolution(incidentId, "Verified and closed by admin");
      addToast("Incident closed", `${incidentId} verified and closed.`, "emerald");
    } catch (err: any) {
      addToast("Close failed", err?.message || "Could not verify incident", "red");
    } finally {
      await loadAll(true);
      setBusy(null);
    }
  };

  const [plans, setPlans] = useState<Record<string, string>>({});
  const [planErrs, setPlanErrs] = useState<Record<string, string>>({});
  const planReq = useRef<Set<string>>(new Set());
  useEffect(() => {
    incidents
      .filter((i) => ["AWAITING_APPROVAL", "RECOMMENDATION_READY"].includes(i.status) && !planReq.current.has(i.incident_id))
      .forEach((i) => {
        planReq.current.add(i.incident_id);
        DigitalTwinApi.getIncidentAnalysis(i.incident_id)
          .then((p) => {
            const r = p?.recommended_alternative;
            setPlans((c) => ({
              ...c,
              [i.incident_id]: !p
                ? "Not analysed yet."
                : r
                ? `${r.title}: ${r.description} (${r.recovery_time_minutes} min, $${r.estimated_cost_usd}, residual risk ${r.residual_risk_score})`
                : "No feasible alternative; manual decision needed.",
            }));
          })
          .catch((e) => {
            planReq.current.delete(i.incident_id); // retry on a later poll
            setPlanErrs((c) => ({ ...c, [i.incident_id]: e?.message || "failed" }));
          });
      });
  }, [incidents]);

  const openIncidents = incidents.filter(
    (i) => !CLOSED.includes(String(i.status))
  );
  const openCritical = openIncidents.filter((i) => ["CRITICAL", "EMERGENCY"].includes(sev(i))).length;
  const awaitingApproval = incidents.filter(
    (i) => i.status === "AWAITING_APPROVAL" || i.status === "RECOMMENDATION_READY"
  );
  const newReports = incidents.filter((i) => i.status === "REPORTED");
  const toVerify = incidents.filter((i) => i.status === "VERIFICATION");
  // Collapse repeated reports (e.g. "Sensor offline: X" re-raised) into one row with a count.
  const newGroups = Object.values(
    newReports.reduce<Record<string, Incident[]>>((acc, i) => {
      (acc[`${i.title}|${rootId(i)}`] ??= []).push(i);
      return acc;
    }, {})
  );
  const selectedEntity = entities.find((e) => e.entity_id === selectedEntityId) || null;

  return (
    <AppShell
      campusHealth={10 - openCritical}
      incidents={incidents}
      entityNames={Object.fromEntries(entities.map((e) => [e.entity_id, e.name]))}
      onSelectIncident={selectIncident}
      toasts={toasts}
      onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
    >
      <div className="space-y-5">
        {/* Header + Hotbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="font-display-pixel text-[34px] leading-none">
              Admin Command
            </h1>
            <p className="font-pixel text-[18px] text-[var(--mute)]">
              Institutional resilience, approvals &amp; 3D twin
            </p>
          </div>
          <Hotbar
            items={HOTBAR_ITEMS.map((item) =>
              item.id === "approvals"
                ? { ...item, badge: awaitingApproval.length + newReports.length + toVerify.length }
                : item
            )}
            activeId={activeTab}
            onSelect={setActiveTab}
          />
        </div>

        {error && <ErrorState message={error} onRetry={() => loadAll()} />}

        {/* 1. OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <BlockPanel animate>
                <div className="font-pixel text-[18px] text-[var(--mute)]">CAMPUS HEALTH</div>
                <div className="mt-2">
                  <Hearts health={10 - openCritical} />
                </div>
              </BlockPanel>
              <BlockPanel animate>
                <div className="font-pixel text-[18px] text-[var(--mute)]">OPEN INCIDENTS</div>
                <div className="font-display-pixel text-[36px] text-[var(--red)] leading-none mt-1">
                  {openIncidents.length}
                </div>
              </BlockPanel>
              <BlockPanel animate>
                <div className="font-pixel text-[18px] text-[var(--mute)]">AWAITING APPROVAL</div>
                <div className="font-display-pixel text-[36px] text-[var(--gold)] leading-none mt-1">
                  {awaitingApproval.length}
                </div>
              </BlockPanel>
              <BlockPanel animate>
                <div className="font-pixel text-[18px] text-[var(--mute)]">ACTIVE TASKS</div>
                <div className="font-display-pixel text-[36px] text-[var(--cyan)] leading-none mt-1">
                  {workOrders.filter((w) => !CLOSED.includes(String(w.status))).length}
                </div>
              </BlockPanel>
            </div>

            <LiveSensors />

            <BlockPanel animate>
              <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2 mb-3">
                Last 5 Campus Events
              </h2>
              {loading ? (
                <LoadingState />
              ) : incidents.length === 0 ? (
                <EmptyState message="No events recorded" />
              ) : (
                <div className="space-y-2">
                  {newestFirst(incidents).slice(0, 5).map((inc) => (
                    <div
                      key={inc.incident_id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[var(--band)] border-2 border-[var(--line)]"
                    >
                      <div>
                        <div className="font-pixel text-[20px]">{inc.title}</div>
                        <div className="text-xs text-[var(--mute)]">
                          {inc.incident_id} · {sev(inc)} · {relTime(inc.created_at)}
                        </div>
                      </div>
                      <StatusBadge status={inc.status} />
                    </div>
                  ))}
                </div>
              )}
            </BlockPanel>
          </div>
        )}

        {/* 2. INCIDENTS */}
        {activeTab === "incidents" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <BlockPanel animate className="lg:col-span-2 space-y-2">
              <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2">
                All Incidents
              </h2>
              {loading ? (
                <LoadingState />
              ) : incidents.length === 0 ? (
                <EmptyState message="No incidents" />
              ) : (
                <div className="space-y-2">
                  {incidents.map((inc) => (
                    <div
                      key={inc.incident_id}
                      onClick={() => selectIncident(inc)}
                      className={`p-3 border-2 cursor-pointer flex flex-wrap items-center justify-between gap-2 ${
                        selectedIncident?.incident_id === inc.incident_id
                          ? "bg-[var(--band)] border-[var(--gold)]"
                          : "bg-[var(--panel)] border-[var(--line)]"
                      }`}
                    >
                      <div>
                        <div className="font-pixel text-[20px]">{inc.title}</div>
                        <div className="text-xs text-[var(--mute)]">
                          {inc.incident_id} · {sev(inc)} · {relTime(inc.created_at)}
                        </div>
                      </div>
                      <StatusBadge status={inc.status} />
                    </div>
                  ))}
                </div>
              )}
            </BlockPanel>

            <BlockPanel animate tone="band" className="space-y-3">
              <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2">
                Incident Detail
              </h2>
              {selectedIncident ? (
                <>
                  <div className="font-pixel text-[22px]">{selectedIncident.title}</div>
                  <StatusBadge status={selectedIncident.status} />
                  <p className="text-sm">{selectedIncident.description}</p>
                  <div className="text-xs text-[var(--mute)] space-y-1">
                    <div>Entity: {rootId(selectedIncident) || "N/A"}</div>
                    <div>Priority: {sev(selectedIncident)}</div>
                  </div>
                  <BlockButton
                    variant="gold"
                    size="sm"
                    className="w-full"
                    disabled={String(selectedIncident.status) !== "REPORTED" || !!busy}
                    onClick={() => handleAnalyze(selectedIncident.incident_id)}
                  >
                    <PixelIcon name="torch" size={18} />
                    {busy === selectedIncident.incident_id ? "Analyzing..." : "Run Cascade Analysis"}
                  </BlockButton>
                  {["AWAITING_APPROVAL", "RECOMMENDATION_READY"].includes(String(selectedIncident.status)) && (
                    <BlockButton variant="primary" size="sm" className="w-full" onClick={() => setActiveTab("approvals")}>
                      <PixelIcon name="check" size={18} />
                      Review &amp; Approve
                    </BlockButton>
                  )}
                  {String(selectedIncident.status) !== "REPORTED" && (
                    <p className="text-xs text-[var(--mute)]">
                      Analysis only runs on REPORTED incidents. This one is {String(selectedIncident.status).replace(/_/g, " ")}.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-[var(--mute)]">Select an incident to inspect.</p>
              )}
            </BlockPanel>
          </div>
        )}

        {/* 3. TWIN */}
        {/* twin stays mounted (hidden) so switching to it doesn't rebuild the 3D scene */}
        {(
          <div className={`grid grid-cols-1 lg:grid-cols-4 gap-4 ${activeTab === "twin" ? "" : "hidden"}`}>
            <BlockPanel animate className="lg:col-span-3 p-2 space-y-2">
              <div className="flex items-center justify-between px-2 pt-1">
                <span className="font-pixel text-[20px]">
                  3D Campus Twin ({twinMode.toUpperCase()})
                </span>
                <div className="flex gap-2">
                  <BlockButton
                    size="sm"
                    variant={twinMode === "3d" ? "gold" : "neutral"}
                    onClick={() => setTwinMode("3d")}
                  >
                    3D
                  </BlockButton>
                  <BlockButton
                    size="sm"
                    variant={twinMode === "wire" ? "gold" : "neutral"}
                    onClick={() => setTwinMode("wire")}
                  >
                    Wire
                  </BlockButton>
                </div>
              </div>
              {selectedIncident && (
                <div ref={twinRef} className="mx-2 px-2 py-1 font-pixel text-[18px] bg-[var(--band)] border-2 border-[var(--gold)] flex justify-between gap-2">
                  <span className="truncate">{selectedIncident.title}</span>
                  <span className="text-[var(--mute)] shrink-0">
                    {selectedEntityId ? rootId(selectedIncident) : `Location not on 3D map: ${rootId(selectedIncident)}`}
                  </span>
                </div>
              )}
              <div className="h-[520px] w-full border-2 border-[var(--line)] overflow-hidden bg-[#0f1220]">
                <CampusTwin
                  mode={twinMode}
                  selectedId={selectedEntityId}
                  marker={selectedIncident && selectedEntityId ? selectedIncident.title : null}
                  statusById={entities.reduce<Record<string, EntityStatus>>((acc, ent) => {
                    const st = String(ent.operational_status || "").toUpperCase();
                    if (st === "UNAVAILABLE" || st === "FAILED") acc[ent.entity_id] = "failed";
                    else if (st === "DEGRADED") acc[ent.entity_id] = "affected";
                    else if (st === "UNKNOWN" || st === "OFFLINE") acc[ent.entity_id] = "unknown";
                    else acc[ent.entity_id] = "normal";
                    return acc;
                  }, {})}
                  onSelect={(id) => setSelectedEntityId(id || null)}
                />
              </div>
            </BlockPanel>

            <LiveSensors />

            <BlockPanel animate tone="band" className="space-y-3">
              <div className="flex items-center justify-between border-b-2 border-[var(--line)] pb-2">
                <h2 className="font-pixel text-[22px]">Entity Inspector</h2>
                {selectedEntityId && (
                  <BlockButton
                    size="sm"
                    variant="neutral"
                    onClick={() => setSelectedEntityId(null)}
                  >
                    Clear
                  </BlockButton>
                )}
              </div>
              {selectedEntity ? (
                <div className="space-y-3 text-sm">
                  <div className="font-pixel text-[22px] leading-tight">{selectedEntity.name}</div>
                  <div className="text-xs text-[var(--mute)]">{selectedEntity.entity_id}</div>
                  <StatusBadge status={selectedEntity.operational_status} />
                  <div className="pt-2 border-t-2 border-[var(--line)] text-xs space-y-1">
                    <div>Type: {selectedEntity.entity_type}</div>
                    <div>Criticality: {selectedEntity.criticality}</div>
                  </div>
                </div>
              ) : selectedEntityId ? (
                <div className="space-y-2 text-sm">
                  <div className="font-pixel text-[22px]">{selectedEntityId}</div>
                  <p className="text-xs text-[var(--mute)]">No backend record for this block.</p>
                </div>
              ) : (
                <p className="text-sm text-[var(--mute)]">
                  Click any room or block in the 3D twin to inspect it. Click empty space or Reset to clear.
                </p>
              )}
            </BlockPanel>
          </div>
        )}

        {/* 4. APPROVALS */}
        {activeTab === "approvals" && (
          <div className="space-y-4">
            <div className="font-pixel text-[20px] text-[var(--mute)]">
              {awaitingApproval.length} to approve · {newReports.length} new reports to analyze · {toVerify.length} fixed, to close
            </div>
            {awaitingApproval.length === 0 && newReports.length === 0 && toVerify.length === 0 ? (
              <EmptyState
                message="No pending approvals"
                hint="Run cascade analysis on an incident to generate recovery recommendations."
              />
            ) : (
              awaitingApproval.map((inc) => (
                <BlockPanel key={inc.incident_id} animate tone="gold" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-pixel text-[24px]">{inc.title}</div>
                      <div className="text-xs text-[var(--mute)]">{inc.incident_id} · {sev(inc)} · {rootId(inc)}</div>
                    </div>
                    <StatusBadge status={inc.status} />
                  </div>
                  <p className="text-sm">{inc.description}</p>
                  <div className="text-sm border-2 border-[var(--line)] bg-[var(--band)] p-2">
                    <span className="font-pixel">E7 recommendation: </span>
                    {plans[inc.incident_id] ?? (planErrs[inc.incident_id] ? `Could not load: ${planErrs[inc.incident_id]}` : "loading...")}
                  </div>

                  {showRejectInput === inc.incident_id && (
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Reason for rejection..."
                      className="w-full p-2 bg-[var(--band)] border-2 border-[var(--red)] text-sm"
                    />
                  )}

                  <div className="flex flex-wrap gap-3 pt-1">
                    <BlockButton
                      variant="primary"
                      size="lg"
                      disabled={!!busy}
                      onClick={() => handleDecision(inc.incident_id, "approve")}
                    >
                      <PixelIcon name="check" size={20} />
                      Approve Recovery Plan
                    </BlockButton>

                    {showRejectInput === inc.incident_id ? (
                      <BlockButton
                        variant="danger"
                        size="lg"
                        disabled={!!busy}
                        onClick={() => handleDecision(inc.incident_id, "reject")}
                      >
                        Confirm Reject
                      </BlockButton>
                    ) : (
                      <BlockButton
                        variant="danger"
                        size="lg"
                        onClick={() => setShowRejectInput(inc.incident_id)}
                      >
                        <PixelIcon name="x" size={20} />
                        Reject
                      </BlockButton>
                    )}
                  </div>
                </BlockPanel>
              ))
            )}
            {toVerify.map((inc) => (
              <BlockPanel key={inc.incident_id} animate tone="band" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[22px]">{inc.title}</div>
                    <div className="text-xs text-[var(--mute)]">{inc.incident_id} · {sev(inc)} · {rootId(inc)} · technician marked the work done</div>
                  </div>
                  <BlockButton variant="primary" size="sm" disabled={!!busy} onClick={() => handleVerify(inc.incident_id)}>
                    {busy === inc.incident_id ? "Closing..." : "Verify & Close"}
                  </BlockButton>
                </div>
              </BlockPanel>
            ))}
            {newGroups.map((g) => { const inc = g[0]; return (
              <BlockPanel key={inc.incident_id} animate tone="band" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[22px]">{inc.title}</div>
                    <div className="text-xs text-[var(--mute)]">{inc.incident_id} · {sev(inc)} · {rootId(inc)} · new report, no work order until you approve{g.length > 1 ? ` · x${g.length} duplicates` : ""}</div>
                  </div>
                  <BlockButton variant="gold" size="sm" disabled={!!busy} onClick={() => handleAnalyze(g.map((x) => x.incident_id))}>
                    {busy === inc.incident_id ? "Analyzing..." : g.length > 1 ? `Analyze all ${g.length}` : "Analyze"}
                  </BlockButton>
                </div>
              </BlockPanel>
            ); })}
          </div>
        )}

        {/* 5. TASKS */}
        {activeTab === "tasks" && (
          <div className="space-y-3">
            {workOrders.length === 0 ? (
              <EmptyState message="No work orders" />
            ) : (
              workOrders.map((wo) => (
                <BlockPanel key={wo.work_order_id} animate className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-pixel text-[21px]">{wo.title}</div>
                      <div className="text-xs text-[var(--mute)]">
                        {wo.work_order_id} · {(wo as any).target_entity_id || "no entity"} · {(wo as any).assigned_department || "no dept"} · Assignee: {wo.assigned_to_user_id || "Unassigned"}
                      </div>
                    </div>
                    <StatusBadge status={wo.status} />
                  </div>
                  <XpBar
                    percent={
                      ["COMPLETED", "VERIFIED"].includes(wo.status) ? 100 : wo.status === "IN_PROGRESS" ? 60 : 20
                    }
                  />
                </BlockPanel>
              ))
            )}
          </div>
        )}

        {/* 6. AUDIT */}
        {activeTab === "audit" && (
          <BlockPanel animate>
            <h2 className="font-pixel text-[24px] border-b-2 border-[var(--line)] pb-2 mb-3">
              Audit Trail (latest 100)
            </h2>
            {auditLogs.length === 0 ? (
              <EmptyState message="No audit entries yet" />
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {auditLogs.slice(0, 100).map((log, i) => (
                  <div
                    key={log.id ?? i}
                    className="p-2.5 bg-[var(--band)] border-2 border-[var(--line)] text-sm flex flex-wrap justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-pixel text-[18px] text-[var(--gold)]">{log.action || "EVENT"}</span>{" "}
                      <span>{log.entity_id || ""}</span>{" "}
                      <span className="text-[var(--mute)]">by {log.user_id || "system"}</span>
                      {log.details && <div className="text-xs text-[var(--mute)] break-words">{log.details}</div>}
                    </div>
                    <span className="text-xs text-[var(--mute)] shrink-0">{fmtTime(log.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </BlockPanel>
        )}
      </div>
    </AppShell>
  );
}
