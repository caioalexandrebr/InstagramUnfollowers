import React from "react";

// What the running scan or unfollow queue is doing: a short label ("Followers")
// and, when there is one, a value ("599/2,470", "7s").
export interface LiveStatus {
  readonly label: string;
  readonly value?: string;
}

interface ScanStatusProps {
  status?: LiveStatus | null;
}

// One status line under the sidebar's percentage that updates in place while
// a scan or unfollow queue runs (instead of a new toast for every page). Kept
// on one line: the label is cut with "…" before the value is.
export const ScanStatus = ({ status }: ScanStatusProps) => {
  if (!status) {
    return null;
  }
  const full = status.value ? `${status.label}: ${status.value}` : status.label;
  return (
    <p className="scan-status" role="status" aria-live="polite" title={full}>
      <span className="scan-status-dot" aria-hidden="true" />
      <span className="scan-status-label">{status.label}</span>
      {status.value && <strong className="scan-status-value">{status.value}</strong>}
    </p>
  );
};
