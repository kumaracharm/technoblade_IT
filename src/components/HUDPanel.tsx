import React from 'react';
import { LayerId, MapVisibility } from '../types/blueprint';
import { Layers, Sliders, Eye } from 'lucide-react';

interface HUDPanelProps {
  selectedLayerId: LayerId;
  onSelectLayer: (layerId: LayerId) => void;
  explodedDistance: number;
  onExplodedChange: (dist: number) => void;
  visibility: MapVisibility;
  onToggleVisibility: (key: keyof MapVisibility) => void;
}

const LAYER_CONFIG: { id: LayerId; label: string }[] = [
  { id: 'roof', label: 'PLANE 04: ADMIN & ROOF' },
  { id: 'floor2', label: 'PLANE 03: RESEARCH LABS' },
  { id: 'floor1', label: 'PLANE 02: ACADEMIC WING' },
  { id: 'ground', label: 'PLANE 01: UTILITY CORE' },
];

const OVERLAY_TOGGLES: { key: keyof MapVisibility; label: string; dotColor: string }[] = [
  { key: 'labels', label: '3D Room Tags', dotColor: 'bg-sky-300' },
  { key: 'site', label: 'Campus Site', dotColor: 'bg-emerald-400' },
  { key: 'power', label: 'Power Bus', dotColor: 'bg-amber-400' },
  { key: 'data', label: 'Fiber Data', dotColor: 'bg-sky-400' },
  { key: 'hvac', label: 'HVAC Chilled', dotColor: 'bg-teal-400' },
];

export const HUDPanel: React.FC<HUDPanelProps> = ({
  selectedLayerId,
  onSelectLayer,
  explodedDistance,
  onExplodedChange,
  visibility,
  onToggleVisibility,
}) => {
  return (
    <div className="absolute top-4 left-4 z-20 w-[224px] pointer-events-auto">
      <div className="bg-[#07264d]/75 backdrop-blur-md border border-white/25 p-2.5 text-xs space-y-2.5 shadow-lg">
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-white/20 pb-1.5">
          <div className="flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-sky-300" />
            <span className="font-bold tracking-wider text-white uppercase text-[10px]">
              3D Floor Planes
            </span>
          </div>
          <span className="text-[9px] text-white/45 font-mono">DIGITAL TWIN</span>
        </div>

        {/* Layer Buttons */}
        <div className="space-y-1">
          <button
            onClick={() => onSelectLayer('all')}
            className={`w-full text-left px-2 py-1.5 border transition-colors flex items-center justify-between text-[10px] font-mono ${
              selectedLayerId === 'all'
                ? 'bg-white/25 border-white text-white font-bold'
                : 'bg-transparent border-white/15 text-white/75 hover:border-white/40 hover:text-white'
            }`}
          >
            <span>ALL LAYERS (4-STOREY)</span>
            <span className="text-[9px] text-white/50">•</span>
          </button>

          {LAYER_CONFIG.map(({ id, label }) => {
            const isSelected = selectedLayerId === id;
            return (
              <button
                key={id}
                onClick={() => onSelectLayer(id)}
                className={`w-full text-left px-2 py-1.5 border transition-colors flex items-center justify-between text-[10px] font-mono ${
                  isSelected
                    ? 'bg-white/25 border-white text-white font-bold'
                    : 'bg-transparent border-white/15 text-white/75 hover:border-white/40 hover:text-white'
                }`}
              >
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Exploded View Slider */}
        <div className="pt-1.5 border-t border-white/20 space-y-1.5">
          <div className="flex items-center justify-between text-[9px] font-mono text-white/80">
            <div className="flex items-center space-x-1">
              <Sliders className="w-3 h-3 text-white/70" />
              <span className="font-semibold uppercase tracking-wider">Exploded View</span>
            </div>
            <span className="text-sky-300">{explodedDistance.toFixed(1)}m</span>
          </div>

          <input
            type="range"
            min="0"
            max="8"
            step="0.1"
            value={explodedDistance}
            onChange={(e) => onExplodedChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/20 rounded-none appearance-none cursor-pointer accent-sky-300"
          />
        </div>

        {/* 3D Map Overlays & MEP Systems */}
        <div className="pt-1.5 border-t border-white/20 space-y-1.5">
          <div className="flex items-center space-x-1 text-[9px] font-mono text-white/75 uppercase tracking-wider">
            <Eye className="w-3 h-3 text-white/70" />
            <span className="font-semibold">3D Plan Overlays</span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {OVERLAY_TOGGLES.map(({ key, label, dotColor }) => {
              const active = visibility[key];
              return (
                <button
                  key={key}
                  onClick={() => onToggleVisibility(key)}
                  className={`px-1.5 py-1 border text-[9px] font-mono flex items-center space-x-1.5 transition-colors ${
                    active
                      ? 'border-white/45 bg-white/15 text-white'
                      : 'border-white/10 bg-transparent text-white/40 hover:text-white/70'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      active ? dotColor : 'bg-white/25'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
