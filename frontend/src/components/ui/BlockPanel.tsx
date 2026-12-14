"use client";

import React from "react";

interface BlockPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  animate?: boolean;
  tone?: "default" | "band" | "danger" | "gold" | "emerald";
}

export function BlockPanel({
  children,
  className = "",
  animate = false,
  tone = "default",
  ...rest
}: BlockPanelProps) {
  const toneClasses: Record<NonNullable<BlockPanelProps["tone"]>, string> = {
    default: "bg-[var(--panel)] border-[var(--line)]",
    band: "bg-[var(--band)] border-[var(--line)]",
    danger: "bg-[var(--panel)] border-[var(--red)]",
    gold: "bg-[var(--panel)] border-[var(--gold)]",
    emerald: "bg-[var(--panel)] border-[var(--emerald)]",
  };

  return (
    <div
      className={`block-bevel p-4 text-[var(--ink)] ${toneClasses[tone]} ${
        animate ? "animate-place-block" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
