"use client";

import type { ReactNode } from "react";

export function Details({ title = "รายละเอียด", children }: { title?: string; children: ReactNode }) {
  return <details className="ui-details" onInvalidCapture={event => { event.currentTarget.open = true; }}>
    <summary>{title}</summary>
    <div className="ui-details-content">{children}</div>
  </details>;
}
