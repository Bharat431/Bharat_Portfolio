"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useRole } from "@/components/providers/role-context";
import { getRoleOption, roleOptions } from "@/lib/roles";

export function RoleSwitcher({ variant = "desktop" }: { variant?: "desktop" | "mobile" }) {
  const { role, setRole } = useRole();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = getRoleOption(role);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      className={`role-switcher role-switcher--${variant} ${open ? "is-open" : ""}`}
      ref={rootRef}
    >
      <button
        type="button"
        className="role-switcher__pill"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={selected ? `Change view, currently ${selected.label}` : "Choose portfolio view"}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className="role-switcher__dot" aria-hidden="true" />
        <span className="role-switcher__prefix">VIEW</span>
        <span className="role-switcher__label">{selected?.label ?? "Select"}</span>
        <ChevronDown size={12} strokeWidth={1.9} className="role-switcher__chevron" />
      </button>

      {open ? (
        <div className="role-switcher__menu" role="menu" aria-label="Portfolio view">
          <span className="role-switcher__hint">CHOOSE A LENS</span>
          {roleOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={role === option.id}
              data-role-option={option.id}
              className={`role-switcher__option ${role === option.id ? "is-active" : ""}`}
              onClick={() => {
                setRole(option.id);
                setOpen(false);
              }}
            >
              <span className="role-switcher__option-copy">
                <strong>{option.label}</strong>
                <span>{option.focusLabel}</span>
              </span>
              {role === option.id ? <Check size={13} strokeWidth={2} /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
