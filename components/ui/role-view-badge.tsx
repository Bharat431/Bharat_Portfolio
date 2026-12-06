"use client";

import { useRole } from "@/components/providers/role-context";
import { getRoleOption } from "@/lib/roles";

export function RoleViewBadge() {
  const { role } = useRole();
  const selected = getRoleOption(role);

  if (!selected) return null;

  return (
    <span className="role-view-badge" data-role-view-badge={selected.id}>
      <span className="role-view-badge__dot" aria-hidden="true" />
      <span className="role-view-badge__label">{selected.label} view</span>
      <span className="role-view-badge__focus">{selected.focusLabel}</span>
    </span>
  );
}
