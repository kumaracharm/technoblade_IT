"use client";

import React from "react";

interface PixelAvatarProps {
  userId: string;
  size?: number;
  className?: string;
}

const SKIN_TONES = ["#f2c6a0", "#e0a97d", "#c68642", "#8d5524", "#ffdbac"];
const HAIR_COLORS = ["#1f1a12", "#4a2c11", "#91751f", "#3d63c9", "#c81e14", "#5a4e70"];
const EYE_COLORS = ["#1f1a12", "#0e8f8c", "#18924a", "#3d63c9"];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministic 8x8 pixel-art face generated from userId.
 */
export function PixelAvatar({ userId, size = 32, className = "" }: PixelAvatarProps) {
  const h = hashString(userId || "twincraft");
  const skin = SKIN_TONES[h % SKIN_TONES.length];
  const hair = HAIR_COLORS[(h >> 3) % HAIR_COLORS.length];
  const eye = EYE_COLORS[(h >> 6) % EYE_COLORS.length];
  const shirt = HAIR_COLORS[(h >> 9) % HAIR_COLORS.length];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className={`block-bevel-sm bg-[var(--panel)] shrink-0 ${className}`}
      aria-label={`Avatar for ${userId}`}
    >
      {/* Hair top */}
      <rect x={1} y={0} width={6} height={2} fill={hair} />
      <rect x={1} y={2} width={1} height={2} fill={hair} />
      <rect x={6} y={2} width={1} height={2} fill={hair} />
      {/* Face */}
      <rect x={2} y={2} width={4} height={4} fill={skin} />
      <rect x={1} y={4} width={1} height={1} fill={skin} />
      <rect x={6} y={4} width={1} height={1} fill={skin} />
      {/* Eyes */}
      <rect x={2} y={3} width={1} height={1} fill={eye} />
      <rect x={5} y={3} width={1} height={1} fill={eye} />
      {/* Mouth */}
      <rect x={3} y={5} width={2} height={1} fill="#8d5524" />
      {/* Shoulders */}
      <rect x={1} y={6} width={6} height={2} fill={shirt} />
    </svg>
  );
}
