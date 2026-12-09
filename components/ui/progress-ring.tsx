"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import { progressPercent } from "@/lib/progress";

export function ProgressRing({ value, target, label, children, size = 244, stroke = 9, color, hideValue = false }: {
  value: number; target: number; label: string; children: ReactNode;
  size?: number; stroke?: number; color?: string; hideValue?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const percent = progressPercent(value, target);
  const radius = 88;
  const style = { "--ring-size": `${size}px`, "--ring-color": color || "var(--accent)" } as CSSProperties;
  return (
    <div className={`progress-ring ${percent === 0 ? "is-empty" : ""}`} style={style} role="progressbar"
      aria-label={label} aria-valuemin={0} aria-valuemax={hideValue ? undefined : Math.max(1, target)} aria-valuenow={hideValue ? undefined : Math.min(Math.max(0, Math.round(value)), target)}
      aria-valuetext={hideValue ? "ซ่อนตัวเลขตามการตั้งค่าของคุณ" : `${Math.round(value)} จากเป้า ${Math.round(target)}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs><linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={color || "var(--accent)"}/><stop offset="1" stopColor={color || "var(--ring-highlight)"}/></linearGradient></defs>
        <circle className="ring-guide" cx="100" cy="100" r="98" pathLength="100"/>
        <circle className="ring-track" cx="100" cy="100" r={radius} strokeWidth={stroke}/>
        <circle className="ring-fill" cx="100" cy="100" r={radius} strokeWidth={stroke}
          pathLength="100" strokeDasharray={`${percent} 100`} stroke={`url(#ring-${id})`}/>
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  );
}
