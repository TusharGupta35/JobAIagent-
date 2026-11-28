"use client";

import { Info } from "lucide-react";

export function InfoBadge({ text }: { text: string }) {
  return (
    <span className="relative inline-flex items-center group">
      <button
        type="button"
        aria-label={text}
        className="text-muted hover:opacity-100 opacity-75 transition-opacity focus:outline-none"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full right-0 sm:left-1/2 sm:-translate-x-1/2 mb-2 w-60 rounded-lg p-2.5 text-[11px] leading-relaxed shadow-xl z-40 surface-shell border border-theme text-secondary"
      >
        {text}
      </span>
    </span>
  );
}
