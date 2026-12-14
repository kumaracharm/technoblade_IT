"use client";

import React from "react";
import { getStatusMeta } from "@/lib/status";

interface StatusBadgeProps {
  status?: string | null;
  className?: string;
}

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-pixel text-[17px] uppercase tracking-wider border-2 rounded-none ${className}`}
      style={{
        borderColor: meta.cssVar,
        color: meta.cssVar,
        backgroundColor: `color-mix(in srgb, ${meta.cssVar} 14%, transparent)`,
      }}
    >
      <span
        className="inline-block w-2 h-2 shrink-0"
        style={{ backgroundColor: meta.cssVar }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
