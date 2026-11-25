import React from 'react';
import { LayerId } from '../types/blueprint';
import { Layers, Sliders } from 'lucide-react';

interface HUDPanelProps {
  selectedLayerId: LayerId;
  onSelectLayer: (layerId: LayerId) => void;
  explodedDistance: number;
  onExplodedChange: (dist: number) => void;
}

const LAYER_CONFIG: { id: LayerId; label: string }[] = [
  { id: 'roof', label: 'PLANE 04: ADMIN' },
  { id: 'floor2', label: 'PLANE 03: LABS' },
  { id: 'floor1', label: 'PLANE 02: CLASSROOMS' },
  { id: 'ground', label: 'PLANE 01: INFRASTRUCTURE' },
];

export const HUDPanel: React.FC<HUDPanelProps> = ({
  selectedLayerId,
  onSelectLayer,
  explodedDistance,
  onExplodedChange,
}) => {
  return (
    <div className="absolute top-4 left-4 z-20 w-[210px] pointer-events-auto">
      <div className="bg-[#0B3B75]/60 backdrop-blur-sm border border-white/25 p-2.5 text-xs space-y-2.5 shadow-md">
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-white/20 pb-1.5">
          <div className="flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-white/90" />
            <span className="font-bold tracking-wider text-white uppercase text-[10px]">
              Layers
            </span>
          </div>
          <span className="text-[9px] text-white/40 font-mono">
            CAD
          </span>
        </div>

        {/* Compact Single-line Layer Buttons */}
        <div className="space-y-1">
          <button
            onClick={() => onSelectLayer('all')}
            className={`w-full text-left px-2 py-1.5 border transition-colors flex items-center justify-between text-[10px] font-mono ${
              selectedLayerId === 'all'
                ? 'bg-white/25 border-white text-white font-bold'
                : 'bg-transparent border-white/15 text-white/75 hover:border-white/40 hover:text-white'
            }`}
          >
            <span>ALL LAYERS</span>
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

        {/* Compact Exploded View Slider */}
        <div className="pt-1.5 border-t border-white/20 space-y-1.5">
          <div className="flex items-center justify-between text-[9px] font-mono text-white/80">
            <div className="flex items-center space-x-1">
              <Sliders className="w-3 h-3 text-white/70" />
              <span className="font-semibold uppercase tracking-wider">Exploded View</span>
            </div>
            <span className="text-white/60">
              {explodedDistance.toFixed(1)}m
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="8"
            step="0.1"
            value={explodedDistance}
            onChange={(e) => onExplodedChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/20 rounded-none appearance-none cursor-pointer accent-white"
          />
        </div>
      </div>
    </div>
  );
};
