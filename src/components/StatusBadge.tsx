"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  UserCheck,
  MessageSquareReply,
  XCircle,
  Clock,
} from "lucide-react";
import type { AuditStatus, Provenance, ReworkRisk } from "@/lib/core/schema";

export function StatusBadge({
  status,
  compact = false,
}: {
  status: AuditStatus;
  compact?: boolean;
}) {
  const padding = compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";

  if (status === "Confirmed") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-confirmed-bg font-medium text-confirmed-fg ${padding}`}
      >
        <CheckCircle2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
        <span>Confirmed</span>
      </span>
    );
  }

  if (status === "Unclear") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-unclear-border bg-unclear-bg font-medium text-unclear-fg ${padding}`}
      >
        <AlertTriangle className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
        <span>Unclear</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-missing-border bg-missing-bg font-medium text-missing-fg ${padding}`}
    >
      <XCircle className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      <span>Missing</span>
    </span>
  );
}

export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  switch (provenance) {
    case "Confirmed (AI)":
      return (
        <span className="inline-flex items-center gap-1 rounded border border-confirmed-border bg-confirmed-bg px-1.5 py-0.5 font-mono text-[10px] font-medium text-confirmed-fg">
          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
          Confirmed (AI)
        </span>
      );
    case "Confirmed (Manual)":
      return (
        <span className="inline-flex items-center gap-1 rounded border border-cobalt/30 bg-cobalt-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-cobalt">
          <UserCheck className="h-2.5 w-2.5" aria-hidden="true" />
          Confirmed (Manual)
        </span>
      );
    case "Confirmed (Follow-Up)":
      return (
        <span className="inline-flex items-center gap-1 rounded border border-confirmed-border bg-emerald-100/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800">
          <MessageSquareReply className="h-2.5 w-2.5" aria-hidden="true" />
          Confirmed (Follow-Up)
        </span>
      );
    case "Unverified Quote":
      return (
        <span className="inline-flex items-center gap-1 rounded border border-unclear-border bg-unclear-bg px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800">
          <ShieldAlert className="h-2.5 w-2.5" aria-hidden="true" />
          Unverified Quote
        </span>
      );
    case "Needs Clarification":
      return (
        <span className="inline-flex items-center gap-1 rounded border border-unclear-border bg-unclear-bg px-1.5 py-0.5 font-mono text-[10px] font-medium text-unclear-fg">
          <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
          Needs Clarification
        </span>
      );
    case "Not Provided":
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded border border-line bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-subtle">
          <Clock className="h-2.5 w-2.5" aria-hidden="true" />
          Not Provided
        </span>
      );
  }
}

export function ReworkRiskBadge({ risk }: { risk: ReworkRisk }) {
  const styles =
    risk === "High"
      ? "border-missing-border bg-missing-bg text-missing-fg"
      : risk === "Medium"
        ? "border-unclear-border bg-unclear-bg text-unclear-fg"
        : "border-line bg-slate-50 text-ink-muted";

  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${styles}`}
      title="Qualitative rework exposure if left unresolved"
    >
      {risk} Risk
    </span>
  );
}
