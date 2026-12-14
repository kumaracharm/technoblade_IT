"use client";

import React from "react";

export type BlockButtonVariant = "primary" | "danger" | "gold" | "neutral";

interface BlockButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BlockButtonVariant;
  size?: "sm" | "md" | "lg";
}

export function BlockButton({
  children,
  variant = "neutral",
  size = "md",
  className = "",
  disabled,
  ...rest
}: BlockButtonProps) {
  const variantClasses: Record<BlockButtonVariant, string> = {
    primary: "bg-[var(--emerald)] text-[#f1f1ea] border-[#0f5e2f]",
    danger: "bg-[var(--red)] text-[#f1f1ea] border-[#7f120c]",
    gold: "bg-[var(--gold)] text-[#1f1a12] border-[#6b4d00]",
    neutral: "bg-[var(--panel)] text-[var(--ink)] border-[var(--line)]",
  };

  const sizeClasses: Record<NonNullable<BlockButtonProps["size"]>, string> = {
    sm: "min-h-[38px] px-3 py-1 text-[18px]",
    md: "min-h-[44px] px-4 py-2 text-[21px]",
    lg: "min-h-[52px] px-6 py-2.5 text-[24px]",
  };

  return (
    <button
      disabled={disabled}
      className={`block-bevel font-pixel inline-flex items-center justify-center gap-2 tracking-wide cursor-pointer select-none transition-transform duration-75 active:translate-y-[2px] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
