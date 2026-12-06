"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { VerticalBarsTransition } from "@/components/VerticalBarsTransition";
import { getRoleOption, isRole, roleFocusSections, type Role } from "@/lib/roles";

type RoleContextValue = {
  role: Role | null;
  introComplete: boolean;
  setRole: (role: Role) => void;
  completeIntro: (role: Role) => void;
};

const RoleContext = createContext<RoleContextValue | null>(null);
const STORAGE_KEY = "bharat-portfolio:role";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role | null>(null);
  const [introComplete, setIntroComplete] = useState(false);
  const [transition, setTransition] = useState<{
    key: number;
    role: Role;
    complete: boolean;
  } | null>(null);
  const transitionKeyRef = useRef(0);
  const transitioningRef = useRef(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (isRole(saved)) setRoleState(saved);
      } catch {
        // Private mode / storage disabled — keep the default state.
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (role) root.dataset.role = role;
    else delete root.dataset.role;

    if (introComplete) root.dataset.intro = "complete";
    else root.dataset.intro = "active";
  }, [role, introComplete]);

  // Tag the sections that matter for the selected role so CSS can surface
  // a quiet "role focus" badge on the matching headings.
  useEffect(() => {
    const selected = getRoleOption(role);
    const focusSections = role ? roleFocusSections[role] : [];

    document
      .querySelectorAll<HTMLElement>("main section[id]")
      .forEach((section) => {
        const focused = focusSections.includes(`#${section.id}`);
        const meta = section.querySelector<HTMLElement>(
          ".section-heading__meta",
        );

        if (focused) {
          section.setAttribute("data-role-focus", role ?? "");
          meta?.setAttribute("data-role-label", selected?.label ?? "");
        } else {
          section.removeAttribute("data-role-focus");
          meta?.removeAttribute("data-role-label");
        }
      });
  }, [role]);

  const persistRole = useCallback((next: Role) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures; the in-memory role still works.
    }
  }, []);

  const setRole = useCallback(
    (next: Role) => {
      if (transitioningRef.current) return;
      if (introComplete && role === next) return;

      transitioningRef.current = true;
      transitionKeyRef.current += 1;
      setTransition({
        key: transitionKeyRef.current,
        role: next,
        complete: false,
      });
    },
    [introComplete, role],
  );

  const completeIntro = useCallback(
    (next: Role) => {
      if (transitioningRef.current) return;

      transitioningRef.current = true;
      transitionKeyRef.current += 1;
      setTransition({
        key: transitionKeyRef.current,
        role: next,
        complete: true,
      });
    },
    [],
  );

  // The overlay is fully covering the viewport here, so swap the live role
  // underneath it before the bars lift away.
  const handleCovered = useCallback(() => {
    if (!transition) return;

    persistRole(transition.role);
    if (transition.complete) setIntroComplete(true);
  }, [persistRole, transition]);

  const handleTransitionComplete = useCallback(() => {
    transitioningRef.current = false;
  }, []);

  const value = useMemo(
    () => ({ role, introComplete, setRole, completeIntro }),
    [role, introComplete, setRole, completeIntro],
  );

  return (
    <RoleContext.Provider value={value}>
      {children}
      <VerticalBarsTransition
        triggerKey={transition?.key ?? 0}
        selectedRole={transition ? getRoleOption(transition.role)?.label ?? "" : ""}
        onCovered={handleCovered}
        onComplete={handleTransitionComplete}
      />
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const value = useContext(RoleContext);
  if (!value) {
    throw new Error("useRole must be used inside RoleProvider.");
  }
  return value;
}
