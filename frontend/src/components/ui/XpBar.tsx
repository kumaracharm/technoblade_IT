"use client";

import React from "react";

interface XpBarProps {
  /** 0 to 100 */
  percent: number;
  label?: string;
  segments?: number;
  className?: string;
}

export function XpBar({
  percent,
  label,
  segments = 10,
  className = "",
}: XpBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const filledSegments = Math.round((clamped / 100) * segments);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="flex justify-between items-center mb-1 font-pixel text-[17px] text-[var(--mute)]">
          <span>{label}</span>
          <span className="text-[var(--emerald)]">{Math.round(clamped)}%</span>
        </div>
      )}
      <div
        className="w-full h-4 bg-[#151929] border-2 border-[#1f1a12] p-[2px] flex gap-[2px]"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: segments }).map((_, i) => {
          const active = i < filledSegments;
          return (
            <div
              key={i}
              className={`flex-1 h-full transition-colors duration-150 ${
                active ? "bg-[var(--emerald)]" : "bg-[#2a2f45]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
