import type Lenis from "lenis";

export const scrollState = {
  y: 0,
  progress: 0,
  velocity: 0,
};

let lenisInstance: Lenis | null = null;
let programmaticToken = 0;
let programmaticScrolling = false;

export function registerLenis(instance: Lenis | null) {
  lenisInstance = instance;
  if (!instance) {
    programmaticScrolling = false;
    programmaticToken += 1;
  }
}

/**
 * True while a nav/back-to-top click is driving Lenis. Scroll-linked heavy
 * children (the flipbook) can skip page turns during the flight and do a
 * single sync when the jump settles.
 */
export function isProgrammaticScroll() {
  return programmaticScrolling;
}

function resolveTop(target: string | number): number | null {
  if (typeof target === "number") return target;

  const element = document.querySelector<HTMLElement>(target);
  if (!element) return null;

  return element.getBoundingClientRect().top + window.scrollY;
}

/**
 * Long jumps (Contact -> About) should not spend the same fixed 1.25s as a
 * short hop. Keep short moves readable and cap long moves so navigation feels
 * immediate instead of queued behind the smooth-scroll animation.
 */
function durationForDistance(distance: number): number {
  const viewport = window.innerHeight || 1;
  const raw = 0.35 + distance / (viewport * 8);
  return Math.min(0.95, Math.max(0.5, raw));
}

export function scrollToTarget(
  target: string | number,
  options?: { offset?: number; immediate?: boolean },
) {
  const offset = options?.offset ?? (typeof target === "number" ? 0 : -72);
  const destinationTop = resolveTop(target);

  if (lenisInstance) {
    if (destinationTop === null) return;

    // Lenis ignores scrollTo while stopped/locked; do not leave the
    // programmatic flag stuck on in that case.
    if (lenisInstance.isStopped || lenisInstance.isLocked) return;

    const immediate = options?.immediate ?? false;
    const destination = destinationTop + offset;
    const distance = Math.abs(destination - lenisInstance.scroll);
    const token = ++programmaticToken;
    programmaticScrolling = true;

    lenisInstance.scrollTo(target, {
      offset,
      immediate,
      duration: durationForDistance(distance),
      onComplete: () => {
        if (token !== programmaticToken) return;

        programmaticScrolling = false;
        // Let scroll-driven children do one final sync after the jump lands.
        window.dispatchEvent(new Event("scroll"));
      },
    });
    return;
  }

  if (destinationTop === null) return;

  const top = destinationTop + offset;

  window.scrollTo({
    top,
    behavior: options?.immediate ? "auto" : "smooth",
  });
}

export function stopScroll() {
  lenisInstance?.stop();
  programmaticScrolling = false;
  programmaticToken += 1;
  document.documentElement.classList.add("lenis-stopped");
}

export function startScroll() {
  lenisInstance?.start();
  document.documentElement.classList.remove("lenis-stopped");
}
