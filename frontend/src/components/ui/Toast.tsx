"use client";

import React, { useEffect } from "react";
import { PixelIcon } from "./PixelIcon";

export interface ToastMessage {
  id: string;
  title?: string;
  message: string;
  tone?: "gold" | "emerald" | "red";
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      setTimeout(() => onDismiss(t.id), 4500)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, onDismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto animate-toast-slide bg-[#1b1f2e] border-[3px] border-[#3d4360] p-3 shadow-lg flex items-start gap-3"
        >
          <div className="shrink-0 mt-0.5">
            <PixelIcon
              name={t.tone === "red" ? "alert" : "seal"}
              size={24}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-pixel text-[18px] text-[#f5c542] leading-tight">
              {t.title ?? "Achievement unlocked!"}
            </div>
            <div className="text-sm text-[#f1f1ea] mt-0.5 break-words">
              {t.message}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-[#a3a8bd] hover:text-white cursor-pointer p-1"
            aria-label="Dismiss notification"
          >
            <PixelIcon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
