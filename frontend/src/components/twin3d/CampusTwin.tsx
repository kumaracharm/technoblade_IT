"use client";

import React, { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { GroundPlane } from "./GroundPlane";
import { CampusSite } from "./CampusSite";
import { CampusBuilding } from "./CampusBuilding";
import { ConduitSystem } from "./ConduitSystem";
import { CameraController } from "./CameraController";
import { SceneThemeProvider } from "./context/SceneThemeContext";
import { LayerId, MapVisibility, RoomSpec } from "./types/blueprint";
import { LAYERS, ROOMS } from "./data/campusData";
import { ReportContext, ReportTarget } from "./context/ReportContext";
import { TapReport } from "./TapReport";

export type EntityStatus =
  | "normal"
  | "affected"
  | "failed"
  | "backup"
  | "alternative"
  | "fixed"
  | "unknown"; // offline sensor: no data, not healthy

const STATUS_COLOR: Record<string, string> = {
  unknown: "#8a8f98", // sensor offline
  failed: "#dc2626",
  affected: "#f59e0b",
};

export interface CampusTwinProps {
  mode: "3d" | "wire";
  selectedId: string | null;
  statusById: Record<string, EntityStatus>;
  onSelect: (id: string) => void;
  reportMode?: boolean; // tap a room/object to report it (student/faculty/worker)
  marker?: string | null; // label pinned on the selected room (e.g. incident title)
}

export function CampusTwin({
  mode,
  selectedId,
  statusById,
  onSelect,
  marker,
  reportMode,
}: CampusTwinProps) {
  const [target, setTarget] = useState<ReportTarget | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<LayerId>("all");
  const [hoveredRoom, setHoveredRoom] = useState<RoomSpec | null>(null);
  const [viewPreset, setViewPreset] = useState<"iso" | "top" | "front" | "side">("iso");
  const [resetTrigger, setResetTrigger] = useState(0);
  const [explodedDistance, setExplodedDistance] = useState(0);
  const [visibility, setVisibility] = useState<MapVisibility>({
    power: true,
    data: true,
    hvac: true,
    labels: true,
    site: true,
  });

  const renderMode = mode === "wire" ? "blueprint" : "realistic";

  const selectedRoom = useMemo(() => {
    if (!selectedId) return null;
    return ROOMS.find((r) => r.id === selectedId || r.name === selectedId || r.backendEntityId === selectedId) ?? null;
  }, [selectedId]);

  // statusById is keyed by backend entity ids; translate to 3D room ids.
  const { powerCutRoomIds, roomColors } = useMemo(() => {
    const set = new Set<string>();
    const colors: Record<string, string> = {};
    for (const room of ROOMS) {
      const st = statusById[room.backendEntityId ?? room.id] ?? statusById[room.id];
      if (st === "failed" || st === "affected") set.add(room.id);
      const c = STATUS_COLOR[st as string];
      if (c) colors[room.id] = c;
    }
    return { powerCutRoomIds: set, roomColors: colors };
  }, [statusById]);

  return (
    <SceneThemeProvider renderMode={renderMode} showLabels={visibility.labels}>
      <div
        className={`relative w-full h-full overflow-hidden select-none ${
          mode === "wire" ? "bg-[#0B3B75]" : "bg-[#0f1b2d]"
        }`}
      >
        {/* Compact View & Layer Controls */}
        <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-1.5">
          {(["iso", "top", "front", "side"] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setViewPreset(preset)}
              className={`px-2 py-1 font-pixel text-[16px] uppercase border-2 cursor-pointer ${
                viewPreset === preset
                  ? "bg-[var(--gold)] text-[#1f1a12] border-[#6b4d00]"
                  : "bg-[#151929]/90 text-[#f1f1ea] border-[#3d4360]"
              }`}
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setExplodedDistance((d) => (d === 0 ? 6 : 0))}
            className="px-2 py-1 font-pixel text-[16px] uppercase border-2 bg-[#151929]/90 text-[#4fe3e0] border-[#3d4360] cursor-pointer"
          >
            {explodedDistance > 0 ? "Collapse" : "Explode"}
          </button>
          <button
            type="button"
            onClick={() => {
              setViewPreset("iso");
              setExplodedDistance(0);
              setSelectedLayerId("all");
              setHoveredRoom(null);
              onSelect("");
              setResetTrigger((n) => n + 1);
            }}
            className="px-2.5 py-1 font-pixel text-[17px] uppercase block-bevel-sm bg-[var(--panel)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)] cursor-pointer"
          >
            Reset
          </button>
        </div>

        {/* Layer Filter Pills */}
        <div className="absolute bottom-2 left-2 z-10 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedLayerId("all")}
            className={`px-2 py-0.5 font-pixel text-[16px] border-2 cursor-pointer ${
              selectedLayerId === "all"
                ? "bg-[var(--emerald)] text-[#f1f1ea] border-[#0f5e2f]"
                : "bg-[#151929]/90 text-[#a3a8bd] border-[#3d4360]"
            }`}
          >
            All Floors
          </button>
          {LAYERS.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setSelectedLayerId(layer.id)}
              className={`px-2 py-0.5 font-pixel text-[16px] border-2 cursor-pointer ${
                selectedLayerId === layer.id
                  ? "bg-[var(--gold)] text-[#1f1a12] border-[#6b4d00]"
                  : "bg-[#151929]/90 text-[#a3a8bd] border-[#3d4360]"
              }`}
            >
              {layer.id}
            </button>
          ))}
        </div>

        {/* Status legend */}
        <div className="absolute bottom-2 right-2 z-10 flex gap-2 px-2 py-1 font-pixel text-[15px] bg-[#151929]/90 text-[#f1f1ea] border-2 border-[#3d4360]">
          {[["#8a8f98", "sensor offline"], ["#dc2626", "failed"], ["#f59e0b", "affected"]].map(([c, l]) => (
            <span key={l} className="flex items-center gap-1">
              <i className="inline-block w-3 h-3" style={{ background: c }} />
              {l}
            </span>
          ))}
        </div>

        {/* Hovered / Selected Callout */}
        {(hoveredRoom || selectedRoom) && (
          <div className="absolute top-2 right-2 z-10 block-tooltip px-3 py-1.5 font-pixel text-[18px]">
            {(selectedRoom || hoveredRoom)?.name} (
            {(selectedRoom || hoveredRoom)?.id})
          </div>
        )}

        {marker && selectedRoom && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-10 px-3 py-1 font-pixel text-[18px] bg-[var(--red)] text-[#f1f1ea] border-2 border-[#7f1d1d] max-w-[80%] truncate">
            {"\u26A0"} {marker} {"\u2192"} {selectedRoom.name}
          </div>
        )}

        <Canvas
          shadows
          onPointerMissed={() => onSelect("")}
          camera={{ position: [28, 22, 28], fov: 45, near: 0.1, far: 500 }}
        >
          <ReportContext.Provider value={reportMode ? setTarget : null}>
          <ambientLight intensity={mode === "wire" ? 0.9 : 0.65} />
          <directionalLight position={[25, 35, 20]} intensity={1.1} castShadow />
          <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
          <CameraController
            viewPreset={viewPreset}
            resetTrigger={resetTrigger}
            selectedRoom={selectedRoom}
            selectedLayerId={selectedLayerId}
            explodedDistance={explodedDistance}
          />
          <GroundPlane />
          {visibility.site && <CampusSite />}
          <CampusBuilding
            selectedLayerId={selectedLayerId}
            selectedRoom={selectedRoom}
            explodedDistance={explodedDistance}
            powerCutRoomIds={powerCutRoomIds}
            roomColors={roomColors}
            onSelectRoom={(room) => {
              onSelect(room.id);
              if (reportMode) setTarget({ objectName: room.name, kind: "room", roomId: room.id });
            }}
            onHoverRoom={setHoveredRoom}
          />
          <ConduitSystem
            selectedLayerId={selectedLayerId}
            explodedDistance={explodedDistance}
            showPower={visibility.power}
            showData={visibility.data}
            showHvac={visibility.hvac}
            showPulses={true}
            powerCutRoomIds={powerCutRoomIds}
          />
          </ReportContext.Provider>
        </Canvas>
        {reportMode && target && <TapReport key={target.roomId + target.objectName} target={target} onClose={() => setTarget(null)} />}
      </div>
    </SceneThemeProvider>
  );
}

