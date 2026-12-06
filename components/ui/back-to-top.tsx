"use client";

import { ArrowUp } from "lucide-react";
import { scrollToTarget } from "@/lib/scroll";

export function BackToTop({ dataLock }: { dataLock?: string }) {
  return (
    <button
      type="button"
      className="back-to-top"
      data-lock={dataLock}
      onClick={() => scrollToTarget("#top", { offset: 0 })}
    >
      <span>BACK TO TOP</span>
      <span className="back-to-top__icon">
        <ArrowUp size={14} strokeWidth={1.6} />
      </span>
    </button>
  );
}
