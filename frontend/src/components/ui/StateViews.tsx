"use client";

import React from "react";
import { BlockPanel } from "./BlockPanel";
import { BlockButton } from "./BlockButton";
import { PixelIcon } from "./PixelIcon";

export function LoadingState({ label = "Loading blocks..." }: { label?: string }) {
  return (
    <BlockPanel className="flex flex-col items-center justify-center py-12 gap-4">
      <div
        className="w-8 h-8 bg-[var(--gold)] border-2 border-[var(--ink)] animate-pixel-spin"
        aria-hidden="true"
      />
      <p className="font-pixel text-[20px] text-[var(--mute)]">{label}</p>
    </BlockPanel>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <BlockPanel tone="danger" className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <PixelIcon name="alert" size={28} />
        <div>
          <div className="font-pixel text-[20px] text-[var(--red)]">
            Redstone Signal Lost
          </div>
          <p className="text-sm text-[var(--ink)]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <BlockButton variant="danger" size="sm" onClick={onRetry}>
          Retry
        </BlockButton>
      )}
    </BlockPanel>
  );
}

export function EmptyState({
  message = "No reports yet",
  hint,
}: {
  message?: string;
  hint?: string;
}) {
  return (
    <BlockPanel tone="band" className="flex flex-col items-center justify-center py-10 text-center gap-2">
      <PixelIcon name="chest" size={32} />
      <p className="font-pixel text-[22px] text-[var(--ink)]">{message}</p>
      {hint && <p className="text-sm text-[var(--mute)] max-w-md">{hint}</p>}
    </BlockPanel>
  );
}
