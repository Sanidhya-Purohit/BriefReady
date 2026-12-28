"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MessageSquareQuote,
  MinusCircle,
  PencilLine,
  SearchCheck,
} from "lucide-react";
import type { AuditStatus, Provenance, ReworkRisk } from "@/lib/core/schema";
import { formatHumanProvenance } from "@/lib/core/exportUtils";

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
        className={`inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-confirmed-bg font-semibold text-confirmed-fg ${padding}`}
      >
        <CheckCircle2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
        <span>Confirmed</span>
      </span>
    );
  }

  if (status === "Unclear") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-unclear-border bg-unclear-bg font-semibold text-unclear-fg ${padding}`}
      >
        <AlertCircle className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
        <span>Unclear</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-missing-border bg-missing-bg font-semibold text-missing-fg ${padding}`}
    >
      <MinusCircle className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      <span>Missing</span>
    </span>
  );
}

export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  const label = formatHumanProvenance(provenance);

  switch (provenance) {
    case "Confirmed (AI)":
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-confirmed-border bg-confirmed-bg/70 px-1.5 py-0.5 text-[10.5px] font-medium text-confirmed-fg">
          <SearchCheck className="h-2.5 w-2.5" aria-hidden="true" />
          {label}
        </span>
      );
    case "Confirmed (Manual)":
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface-warm px-1.5 py-0.5 text-[10.5px] font-medium text-ink">
          <PencilLine className="h-2.5 w-2.5" aria-hidden="true" />
          {label}
        </span>
      );
    case "Confirmed (Follow-Up)":
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-confirmed-border bg-[#d7efe4] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#084d38]">
          <MessageSquareQuote className="h-2.5 w-2.5" aria-hidden="true" />
          {label}
        </span>
      );
    case "Unverified Quote":
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-unclear-border bg-unclear-bg px-1.5 py-0.5 text-[10.5px] font-medium text-unclear-fg">
          <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
          {label}
        </span>
      );
    case "Needs Clarification":
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-unclear-border bg-unclear-bg px-1.5 py-0.5 text-[10.5px] font-medium text-unclear-fg">
          <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
          {label}
        </span>
      );
    case "Not Provided":
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-warm px-1.5 py-0.5 text-[10.5px] font-medium text-ink-subtle">
          <Clock className="h-2.5 w-2.5" aria-hidden="true" />
          {label}
        </span>
      );
  }
}

export function ReworkRiskBadge({ risk }: { risk: ReworkRisk }) {
  const dotColor =
    risk === "High"
      ? "bg-missing-fg"
      : risk === "Medium"
        ? "bg-unclear-fg"
        : "bg-ink-subtle";

  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-warm px-1.5 py-0.5 text-[10.5px] font-medium text-ink-muted"
      title="Impact on quote accuracy if left unanswered"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      {risk} impact
    </span>
  );
}
