"use client";

import { useEffect } from "react";

const SCRIPT_SRC = "/obsidian-widow.js";
const SCRIPT_SELECTOR = 'script[data-obsidian-widow="true"]';
const EXCLUDE_SELECTOR = '#contact, .contact, [data-spider="off"]';

type ObsidianWidowApi = {
  clearWeb: () => void;
  destroy: () => void;
};

type ObsidianWidowWindow = Window & {
  OBSIDIAN_WIDOW_MANUAL?: boolean;
  ObsidianWidow?: {
    init: (options?: Record<string, unknown>) => ObsidianWidowApi;
  };
  __obsidianWidow?: ObsidianWidowApi | null;
};

/**
 * Loads the dependency-free Obsidian Widow script once after mount and keeps a
 * single spider instance alive across client-side navigation.
 */
export function ObsidianWidow() {
  useEffect(() => {
    const w = window as ObsidianWidowWindow;

    // Keep the script from auto-initialising so we control the single init call.
    w.OBSIDIAN_WIDOW_MANUAL = true;

    let cancelled = false;

    const start = () => {
      if (cancelled || w.__obsidianWidow) return;
      w.ObsidianWidow?.init();
    };

    let script = document.querySelector<HTMLScriptElement>(SCRIPT_SELECTOR);

    if (script) {
      if (w.ObsidianWidow) start();
      else script.addEventListener("load", start, { once: true });
    } else {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.defer = true;
      script.dataset.obsidianWidow = "true";
      script.dataset.count = "1";
      script.dataset.exclude = EXCLUDE_SELECTOR;
      script.addEventListener("load", start, { once: true });
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
      w.__obsidianWidow?.destroy();
    };
  }, []);

  return null;
}
