import type { ReactNode } from "react";

/** Decorative raised icon tile. Labels live beside it, never inside the artwork. */
export function SculptedIcon({ children, size = "medium" }: { children: ReactNode; size?: "small" | "medium" | "large" }) {
  return <span className={`sculpted-icon sculpted-icon-${size}`} aria-hidden="true">
    <span className="sculpted-icon-face">{children}</span>
  </span>;
}
