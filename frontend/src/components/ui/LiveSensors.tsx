"use client";

import React, { useEffect, useState } from "react";
import { API_BASE } from "@/services/config";
import { BlockPanel } from "./BlockPanel";

type Reading = { entity_id: string; value: number; fresh: boolean };

/** Real readings from the sensor machine, via the backend feed. Grey = no data for 15 s (never shown as 0). */
export function LiveSensors() {
  const [source, setSource] = useState("CONNECTING…");
  const [sensors, setSensors] = useState<Record<string, Reading>>({});

  useEffect(() => {
    const es = new EventSource(`${API_BASE}/demo/stream`);
    es.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data);
        setSource(d.source ?? "SYNTHETIC LIVE DATA");
        setSensors(d.sensors ?? {});
      } catch {
        /* ignore malformed frame */
      }
    };
    es.onerror = () => setSource("BACKEND UNREACHABLE");
    return () => es.close();
  }, []);

  const tone = source === "LIVE SENSORS" ? "text-emerald-400" : "text-[var(--stone)]";
  const rows = Object.entries(sensors);

  return (
    <BlockPanel tone="band" className="space-y-2" aria-live="polite">
      <div className="flex items-center justify-between border-b-2 border-[var(--line)] pb-2">
        <span className="font-bold uppercase tracking-wide">Live sensors</span>
        <span className={`text-xs font-bold ${tone}`}>{source}</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm opacity-70">No sensor machine connected yet.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-1 text-sm font-mono">
          {rows.filter(([, r]) => r).map(([metric, r]) => (
            <li key={metric} className={r.fresh ? "" : "opacity-50"} title={r.fresh ? "live" : "offline: last known value"}>
              <span className="opacity-70">{r.entity_id} · {metric}</span>{" "}
              <strong>{Number.isFinite(Number(r.value)) ? Number(r.value).toFixed(1) : "-"}</strong>
              {!r.fresh && <span className="ml-1 text-xs">(offline)</span>}
            </li>
          ))}
        </ul>
      )}
    </BlockPanel>
  );
}
