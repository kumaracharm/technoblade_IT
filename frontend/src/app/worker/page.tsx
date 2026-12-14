"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Hotbar, HotbarItem } from "@/components/ui/Hotbar";
import { BlockPanel } from "@/components/ui/BlockPanel";
import { BlockButton } from "@/components/ui/BlockButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { XpBar } from "@/components/ui/XpBar";
import { ToastMessage } from "@/components/ui/Toast";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DigitalTwinApi } from "@/services/api";
import { WorkOrder } from "@/types/digital-twin";

const HOTBAR_ITEMS: HotbarItem[] = [
  { id: "tasks", label: "My tasks", icon: "pickaxe" },
  { id: "alerts", label: "Alerts", icon: "bell" },
];

function getTaskProgress(status: string): number {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
    case "VERIFIED":
      return 100;
    case "IN_PROGRESS":
      return 60;
    case "ASSIGNED":
      return 25;
    default:
      return 10;
  }
}

export default function WorkerDashboardPage() {
  const [activeTab, setActiveTab] = useState("tasks");
  const [tasks, setTasks] = useState<WorkOrder[]>([]);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await DigitalTwinApi.getWorkOrders();
      setTasks(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load work orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleStatusChange = async (id: string, nextStatus: "IN_PROGRESS" | "COMPLETED") => {
    try {
      await DigitalTwinApi.updateWorkOrderStatus(id, nextStatus, notes[id]);
      setToasts((p) => [
        ...p,
        {
          id: String(Date.now()),
          title: "Achievement unlocked!",
          message: `Task ${id} marked ${nextStatus}.`,
        },
      ]);
      await loadTasks();
    } catch (err: any) {
      setToasts((p) => [
        ...p,
        { id: String(Date.now()), title: "Update failed", message: err?.message || "Error", tone: "red" },
      ]);
    }
  };

  return (
    <AppShell
      toasts={toasts}
      onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
    >
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display-pixel text-[32px] leading-none">
              Worker Dispatch
            </h1>
            <p className="font-pixel text-[18px] text-[var(--mute)]">
              Field tasks &amp; repair lifecycle
            </p>
          </div>
          <Hotbar items={HOTBAR_ITEMS} activeId={activeTab} onSelect={setActiveTab} />
        </div>

        {error && <ErrorState message={error} onRetry={loadTasks} />}

        {activeTab === "tasks" && (
          <div className="space-y-4">
            {loading ? (
              <LoadingState />
            ) : tasks.length === 0 ? (
              <EmptyState message="No tasks assigned" hint="You are all caught up." />
            ) : (
              tasks.map((task) => {
                const isAck = acknowledgedIds[task.work_order_id];
                const progress = getTaskProgress(task.status);
                return (
                  <BlockPanel key={task.work_order_id} animate className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-pixel text-[22px] leading-tight">
                          {task.title}
                        </div>
                        <div className="text-xs text-[var(--mute)]">
                          {task.work_order_id} • Priority: {task.priority} • Location:{" "}
                          {(task as any).target_entity_id || (task as any).entity_id || "Campus"}
                        </div>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    <XpBar percent={progress} label="Task Progress" />

                    <input
                      type="text"
                      value={notes[task.work_order_id] || ""}
                      onChange={(e) =>
                        setNotes((p) => ({ ...p, [task.work_order_id]: e.target.value }))
                      }
                      placeholder="Optional completion note..."
                      className="w-full p-2 bg-[var(--band)] border-2 border-[var(--line)] text-sm"
                    />

                    <div className="flex flex-wrap gap-2">
                      <BlockButton
                        size="sm"
                        variant={isAck ? "gold" : "neutral"}
                        onClick={() =>
                          setAcknowledgedIds((p) => ({ ...p, [task.work_order_id]: true }))
                        }
                      >
                        {isAck ? "Acknowledged (Local)" : "Acknowledge (Local preview)"}
                      </BlockButton>

                      <BlockButton
                        size="sm"
                        variant="gold"
                        disabled={task.status === "IN_PROGRESS" || task.status === "COMPLETED"}
                        onClick={() => handleStatusChange(task.work_order_id, "IN_PROGRESS")}
                      >
                        Start
                      </BlockButton>

                      <BlockButton
                        size="sm"
                        variant="primary"
                        disabled={task.status === "COMPLETED"}
                        onClick={() => handleStatusChange(task.work_order_id, "COMPLETED")}
                      >
                        Complete
                      </BlockButton>
                    </div>
                  </BlockPanel>
                );
              })
            )}
          </div>
        )}

        {activeTab === "alerts" && (
          <EmptyState
            message="No unread worker alerts"
            hint="Use the bell icon in the top bar for dispatch notifications."
          />
        )}
      </div>
    </AppShell>
  );
}
