import React from 'react';
import { RotateCcw } from 'lucide-react';

interface HeaderBarProps {
  onResetView: () => void;
  viewPreset: 'iso' | 'top' | 'front' | 'side';
  onChangeViewPreset: (preset: 'iso' | 'top' | 'front' | 'side') => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onResetView,
  viewPreset,
  onChangeViewPreset
}) => {
  return (
    <div className="absolute top-4 right-4 z-30 flex items-center space-x-2 pointer-events-auto">
      {/* Floating View Presets Group */}
      <div className="flex items-center border border-white/25 bg-[#0B3B75]/70 backdrop-blur-sm text-[10px] font-mono shadow-md">
        <button
          onClick={() => onChangeViewPreset('iso')}
          className={`px-2.5 py-1.5 transition-colors ${
            viewPreset === 'iso'
              ? 'bg-white text-[#0B3B75] font-bold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
          title="Isometric View"
        >
          ISO 3D
        </button>
        <button
          onClick={() => onChangeViewPreset('top')}
          className={`px-2.5 py-1.5 border-l border-white/20 transition-colors ${
            viewPreset === 'top'
              ? 'bg-white text-[#0B3B75] font-bold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
          title="Top Plan View"
        >
          PLAN (TOP)
        </button>
        <button
          onClick={() => onChangeViewPreset('front')}
          className={`px-2.5 py-1.5 border-l border-white/20 transition-colors ${
            viewPreset === 'front'
              ? 'bg-white text-[#0B3B75] font-bold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
          title="Front Elevation View"
        >
          ELEV (FRONT)
        </button>
        <button
          onClick={() => onChangeViewPreset('side')}
          className={`px-2.5 py-1.5 border-l border-white/20 transition-colors ${
            viewPreset === 'side'
              ? 'bg-white text-[#0B3B75] font-bold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
          title="West Elevation View"
        >
          ELEV (WEST)
        </button>
      </div>

      {/* Floating Reset View Button */}
      <button
        onClick={onResetView}
        className="border border-white/25 bg-[#0B3B75]/70 hover:bg-white/20 hover:border-white/50 backdrop-blur-sm px-2.5 py-1.5 text-white text-[10px] font-mono tracking-wider uppercase transition-colors flex items-center space-x-1.5 shadow-md"
        title="Reset Camera View"
      >
        <RotateCcw className="w-3 h-3 text-white" />
        <span>Reset View</span>
      </button>
    </div>
  );
};
