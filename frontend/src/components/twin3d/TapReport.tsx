"use client";

import React, { useState } from "react";
import { API_BASE } from "@/services/config";
import { AuthService } from "@/services/auth";
import { ROOMS } from "./data/campusData";
import { ReportTarget } from "./context/ReportContext";

const CHIPS: Record<string, string[]> = {
  pc: ["Won't turn on", "No internet", "Screen broken", "Slow"],
  projector: ["No display", "Blurry", "Won't turn on"],
  smartboard: ["No display", "Touch not working", "Won't turn on"],
  ac: ["Not cooling", "Noisy", "Water leaking"],
  fan: ["Not cooling", "Noisy"],
  light: ["Not working", "Flickering"],
  bench: ["Broken", "Loose / unsafe"],
  room: ["Power out", "Too hot", "No internet", "Sparks / smoke"],
  other: ["Not working", "Other"],
};

export function TapReport({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const [bad, setBad] = useState(false);
  const [chip, setChip] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const room = ROOMS.find((r) => r.id === target.roomId);
  const chips = CHIPS[target.kind] ?? CHIPS.other;

  async function send() {
    if (!room?.backendEntityId || !chip) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = AuthService.getSession()?.token;
      const res = await fetch(`${API_BASE}/incidents`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          title: `${target.objectName} · ${chip}`,
          description: note ? `${chip} — ${note}` : chip,
          root_entity_id: room.backendEntityId,
          priority: /spark|smoke|fire|water/i.test(chip) ? "HIGH" : "MEDIUM",
          source_type: "REPORTED",
          metadata_json: { object: target.objectName, kind: target.kind, chip, via: "3d-tap" },
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(typeof body?.detail === "string" ? body.detail : JSON.stringify(body?.detail ?? res.statusText));
      setMsg({ ok: true, text: `Reported. Incident ${body?.incident_id ?? ""}` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Request failed" });
    } finally {
      setBusy(false);
    }
  }

  const btn = "px-3 py-2 font-pixel text-[18px] border-2 cursor-pointer";
  return (
    <div
      className="absolute z-20 bottom-2 left-1/2 -translate-x-1/2 w-[min(92%,380px)] p-3 bg-[#151929] text-[#f1f1ea] border-2 border-[#3d4360]"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex justify-between items-start gap-2">
        <div className="font-pixel text-[20px]">
          {target.objectName} <span className="text-[#a3a8bd]">· {room?.name ?? target.roomId}</span>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer text-[20px]">×</button>
      </div>
      {!room?.backendEntityId ? (
        <p className="mt-2 font-pixel text-[18px] text-[#f59e0b]">This room isn&apos;t registered yet</p>
      ) : msg?.ok ? (
        <p className="mt-2 font-pixel text-[18px] text-[#4ade80]">{msg.text}</p>
      ) : !bad ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className={`${btn} bg-[#15803d] border-[#0f5e2f]`} onClick={() => { setMsg({ ok: true, text: "Thanks for checking!" }); setTimeout(onClose, 1200); }}>Working ✓</button>
          <button type="button" className={`${btn} bg-[#b91c1c] border-[#7f1d1d]`} onClick={() => setBad(true)}>Not working ✗</button>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button key={c} type="button" onClick={() => setChip(c)} className={`${btn} !py-1 !text-[16px] ${chip === c ? "bg-[var(--gold)] text-[#1f1a12] border-[#6b4d00]" : "bg-[#0f1b2d] border-[#3d4360]"}`}>{c}</button>
            ))}
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note" className="px-2 py-1 bg-[#0f1b2d] border-2 border-[#3d4360] text-[16px]" />
          <button type="button" disabled={!chip || busy} onClick={send} className={`${btn} bg-[var(--gold)] text-[#1f1a12] border-[#6b4d00] disabled:opacity-50`}>{busy ? "Sending…" : "Send"}</button>
        </div>
      )}
      {msg && !msg.ok && <p className="mt-2 text-[14px] text-[#f87171]">{msg.text}</p>}
    </div>
  );
}
