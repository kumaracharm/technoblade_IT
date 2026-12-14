"use client";

import React, { useEffect, useRef, useState } from "react";

interface HeartsProps {
  /** Number of filled hearts (0 to 10) */
  health: number;
  max?: number;
  className?: string;
}

export function Hearts({ health, max = 10, className = "" }: HeartsProps) {
  const clamped = Math.max(0, Math.min(max, Math.round(health)));
  const prevRef = useRef(clamped);
  const [hopIndex, setHopIndex] = useState<number | null>(null);

  useEffect(() => {
    if (clamped < prevRef.current) {
      setHopIndex(clamped);
      const t = setTimeout(() => setHopIndex(null), 400);
      prevRef.current = clamped;
      return () => clearTimeout(t);
    }
    prevRef.current = clamped;
  }, [clamped]);

  return (
    <div
      className={`inline-flex items-center gap-1 ${className}`}
      role="img"
      aria-label={`Campus health: ${clamped} out of ${max} hearts`}
      title={`Campus Health: ${clamped}/${max}`}
    >
      {Array.from({ length: max }).map((_, idx) => {
        const filled = idx < clamped;
        const isHopping = hopIndex === idx;
        return (
          <svg
            key={idx}
            width={18}
            height={18}
            viewBox="0 0 8 8"
            shapeRendering="crispEdges"
            className={isHopping ? "animate-heart-hop" : ""}
          >
            {/* Outline */}
            <path
              d="M1 0h2v1h2V0h2v1h1v3H7v1H6v1H5v1H3V6H2V5H1V4H0V1h1V0z"
              fill="#1f1a12"
            />
            {/* Fill */}
            <path
              d="M1 1h2v1h2V1h2v3H6v1H5v1H3V5H2V4H1V1z"
              fill={filled ? "#ff3b2a" : "#6f7385"}
            />
            {/* Highlight */}
            {filled && <rect x={2} y={2} width={1} height={1} fill="#ffd1cc" />}
          </svg>
        );
      })}
    </div>
  );
}
