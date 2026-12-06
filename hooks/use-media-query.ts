"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * useSyncExternalStore keeps SSR deterministic (false) and avoids setting
 * state from inside an effect when the viewport or preference changes.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
