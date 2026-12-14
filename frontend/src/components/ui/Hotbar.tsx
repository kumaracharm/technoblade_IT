"use client";

import React, { useEffect } from "react";
import { PixelIcon, PixelIconName } from "./PixelIcon";

export interface HotbarItem {
  id: string;
  label: string;
  icon: PixelIconName;
  badge?: number;
}

interface HotbarProps {
  items: HotbarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  className?: string;
}

export function Hotbar({ items, activeId, onSelect, className = "" }: HotbarProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= items.length) {
        e.preventDefault();
        onSelect(items[num - 1].id);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items, onSelect]);

  return (
    <nav
      aria-label="Workspace hotbar"
      className={`inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-[var(--band)] block-bevel ${className}`}
    >
      {items.map((item, idx) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            title={`${item.label} (Press ${idx + 1})`}
            aria-current={isActive ? "page" : undefined}
            className={`relative group flex items-center gap-2 px-2.5 h-12 min-w-[48px] border-2 cursor-pointer transition-transform duration-75 active:translate-y-[1px] focus-visible:outline-[3px] focus-visible:outline-[var(--gold)] ${
              isActive
                ? "bg-[var(--panel)] border-[var(--gold)] -translate-y-[2px] shadow-[0_3px_0_var(--gold)]"
                : "bg-[var(--panel)]/70 border-[var(--line)] hover:border-[var(--ink)]"
            }`}
          >
            <span className="font-pixel text-[16px] text-[var(--mute)] leading-none">
              {idx + 1}
            </span>
            <PixelIcon name={item.icon} size={22} />
            <span className="font-pixel text-[19px] text-[var(--ink)] hidden sm:inline">
              {item.label}
            </span>
            {typeof item.badge === "number" && item.badge > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 bg-[var(--red)] text-[#f1f1ea] font-pixel text-[16px] leading-none">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
