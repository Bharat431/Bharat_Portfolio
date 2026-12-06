"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import type { Project } from "@/lib/data";

/**
 * react-pageflip + StPageFlip are only needed once the work section renders.
 * Keeping the dynamic import inside a Client Component makes Next split the
 * flipbook into its own chunk; SSR stays enabled because the library only
 * touches the DOM inside effects.
 */
const RealisticWorkFlipbook = dynamic(
  async () => {
    const mod = await import("@/components/work/realistic-work-flipbook");
    // Resolve the named export explicitly. Older/HMR-cached versions of this
    // module can end up with an undefined `default`, which makes React throw
    // "Lazy element type must resolve to a class or function".
    return mod.RealisticWorkFlipbook ?? mod.default;
  },
  {
    loading: () => (
      <div className="work-flipbook-skeleton" aria-hidden="true">
        <span>SELECTED PROJECT / LOADING</span>
      </div>
    ),
  },
);

type WorkFlipbookLazyProps = {
  projects: Project[];
  aside?: ReactNode;
};

export function WorkFlipbookLazy(props: WorkFlipbookLazyProps) {
  return <RealisticWorkFlipbook {...props} />;
}
