"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useDialog } from "@/hooks/use-dialog";
import { SculptedIcon } from "./sculpted-icon";

export function Dialog({ title, close, children, icon }: { title: string; close: () => void; children: ReactNode; icon?: ReactNode }) {
  const ref = useDialog(close);
  return (
    <div className="overlay" onClick={close}>
      <div ref={ref} className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={event => event.stopPropagation()}>
        <header className="dialog-header">
          <h2 id="dialog-title">{icon && <SculptedIcon>{icon}</SculptedIcon>}<span>{title}</span></h2>
          <button className="icon-button" aria-label="ปิด" onClick={close}><X/></button>
        </header>
        <div className="dialog-content">{children}</div>
      </div>
    </div>
  );
}
