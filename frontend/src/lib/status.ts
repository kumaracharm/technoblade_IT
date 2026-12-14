/**
 * Single source of truth for IncidentStatus and WorkOrderStatus colours & labels.
 * Matches FRONTEND_GUIDE.md section 4.3.
 */

export type StatusTone = "stone" | "cyan" | "gold" | "lapis" | "emerald" | "red";

export interface StatusMeta {
  label: string;
  tone: StatusTone;
  cssVar: string;
}

const STATUS_MAP: Record<string, StatusMeta> = {
  // New / waiting -> --stone
  REPORTED: { label: "Reported", tone: "stone", cssVar: "var(--stone)" },
  VALIDATING: { label: "Validating", tone: "stone", cssVar: "var(--stone)" },
  CREATED: { label: "Created", tone: "stone", cssVar: "var(--stone)" },

  // Being analysed -> --cyan
  CONFIRMED: { label: "Confirmed", tone: "cyan", cssVar: "var(--cyan)" },
  ANALYZING: { label: "Analyzing", tone: "cyan", cssVar: "var(--cyan)" },
  RECOMMENDATION_READY: { label: "Rec. Ready", tone: "cyan", cssVar: "var(--cyan)" },

  // Needs a human -> --gold
  AWAITING_APPROVAL: { label: "Awaiting Approval", tone: "gold", cssVar: "var(--gold)" },

  // Work happening -> --lapis
  ASSIGNED: { label: "Assigned", tone: "lapis", cssVar: "var(--lapis)" },
  IN_PROGRESS: { label: "In Progress", tone: "lapis", cssVar: "var(--lapis)" },
  PENDING_PARTS: { label: "Pending Parts", tone: "lapis", cssVar: "var(--lapis)" },

  // Done -> --emerald
  VERIFICATION: { label: "Verification", tone: "emerald", cssVar: "var(--emerald)" },
  COMPLETED: { label: "Completed", tone: "emerald", cssVar: "var(--emerald)" },
  VERIFIED: { label: "Verified", tone: "emerald", cssVar: "var(--emerald)" },
  RESOLVED: { label: "Resolved", tone: "emerald", cssVar: "var(--emerald)" },
  CLOSED: { label: "Closed", tone: "emerald", cssVar: "var(--emerald)" },

  // Problem -> --red
  REJECTED: { label: "Rejected", tone: "red", cssVar: "var(--red)" },
  CANCELLED: { label: "Cancelled", tone: "red", cssVar: "var(--red)" },
  FAILED: { label: "Failed", tone: "red", cssVar: "var(--red)" },
  DUPLICATE: { label: "Duplicate", tone: "stone", cssVar: "var(--stone)" },
};

export function getStatusMeta(rawStatus?: string | null): StatusMeta {
  if (!rawStatus) {
    return { label: "UNKNOWN", tone: "stone", cssVar: "var(--stone)" };
  }
  const key = rawStatus.toUpperCase().trim();
  return (
    STATUS_MAP[key] ?? {
      label: rawStatus,
      tone: "stone",
      cssVar: "var(--stone)",
    }
  );
}
