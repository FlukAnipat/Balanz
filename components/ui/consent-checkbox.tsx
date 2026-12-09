"use client";

import type { ReactNode } from "react";

export function ConsentCheckbox({ checked, onChange, children, required = false, disabled = false, name }: {
  checked: boolean; onChange: (checked: boolean) => void; children: ReactNode;
  required?: boolean; disabled?: boolean; name: string;
}) {
  return (
    <label className="consent-checkbox">
      <input type="checkbox" name={name} checked={checked} onChange={event => onChange(event.target.checked)} required={required} disabled={disabled}/>
      <span className="consent-copy">{children}</span>
    </label>
  );
}
