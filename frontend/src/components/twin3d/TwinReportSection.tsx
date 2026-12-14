"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const CampusTwin = dynamic(() => import("./CampusTwin").then((m) => m.CampusTwin), {
  ssr: false,
  loading: () => <div className="h-full grid place-items-center font-pixel text-[var(--ink)]">Loading map…</div>,
});

export function TwinReportSection() {
  const [sel, setSel] = useState<string | null>(null);
  return (
    <section className="mb-4">
      <p className="font-pixel text-[18px] mb-1">Tap the broken thing to report it</p>
      <div className="h-[420px] border-2 border-[var(--line)]">
        <CampusTwin mode="3d" reportMode selectedId={sel} statusById={{}} onSelect={(id) => setSel(id || null)} />
      </div>
    </section>
  );
}
