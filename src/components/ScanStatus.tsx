import React from "react";

interface ScanStatusProps {
  // Live progress text; nothing is shown when null.
  text?: string | null;
}

// One status line under the sidebar's percentage that updates in place while
// a scan or unfollow queue runs (instead of a new toast for every page).
export const ScanStatus = ({ text }: ScanStatusProps) => {
  if (!text) {
    return null;
  }
  return (
    <p className="scan-status" role="status" aria-live="polite">
      <span className="scan-status-dot" aria-hidden="true" />
      <span className="scan-status-text">{text}</span>
    </p>
  );
};
