import React from 'react';
import { RotateCcw, Box, Compass } from 'lucide-react';
import { RenderMode } from '../types/blueprint';

interface HeaderBarProps {
  onResetView: () => void;
  viewPreset: 'iso' | 'top' | 'front' | 'side';
  onChangeViewPreset: (preset: 'iso' | 'top' | 'front' | 'side') => void;
  renderMode: RenderMode;
  onChangeRenderMode: (mode: RenderMode) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onResetView,
  viewPreset,
  onChangeViewPreset,
  renderMode,
  onChangeRenderMode,
}) => {
  return (
    <div className="absolute top-4 right-4 z-30 flex flex-wrap items-center justify-end gap-2 pointer-events-auto">
      {/* 3D Render Style Switch */}
      <div className="flex items-center border border-white/25 bg-[#07264d]/80 backdrop-blur-md text-[10px] font-mono shadow-md">
        <button
          onClick={() => onChangeRenderMode('realistic')}
          className={`px-2.5 py-1.5 flex items-center space-x-1.5 transition-colors ${
            renderMode === 'realistic'
              ? 'bg-sky-400 text-[#07182c] font-bold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
          title="Architectural Realistic 3D View"
        >
          <Box className="w-3 h-3" />
          <span>3D REALISTIC</span>
        </button>
        <button
          onClick={() => onChangeRenderMode('blueprint')}
          className={`px-2.5 py-1.5 border-l border-white/20 flex items-center space-x-1.5 transition-colors ${
            renderMode === 'blueprint'
              ? 'bg-white text-[#0B3B75] font-bold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
          title="Engineering CAD Wireframe Blueprint"
        >
          <Compass className="w-3 h-3" />
          <span>CAD BLUEPRINT</span>
        </button>
      </div>

      {/* Floating View Presets Group */}
      <div className="flex items-center border border-white/25 bg-[#07264d]/80 backdrop-blur-md text-[10px] font-mono shadow-md">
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
        className="border border-white/25 bg-[#07264d]/80 hover:bg-white/20 hover:border-white/50 backdrop-blur-md px-2.5 py-1.5 text-white text-[10px] font-mono tracking-wider uppercase transition-colors flex items-center space-x-1.5 shadow-md"
        title="Reset Camera View"
      >
        <RotateCcw className="w-3 h-3 text-white" />
        <span>Reset View</span>
      </button>
    </div>
  );
};
