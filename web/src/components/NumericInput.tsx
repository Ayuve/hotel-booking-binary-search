"use client";

import React, { useEffect, useState } from "react";

interface NumericInputProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
  className?: string;
  ariaLabel?: string;
}

/**
 * Controlled integer input that keeps an internal string draft so users can
 * freely backspace/clear a `0` before typing a new number without snapping back to `0`.
 */
export default function NumericInput({
  value,
  min = 0,
  max,
  onChange,
  className,
  ariaLabel,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    const parsed = draft.trim() === "" ? NaN : Number(draft);
    if (parsed !== value) {
      setDraft(String(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const clampInt = (n: number) => {
    let out = Math.trunc(n);
    if (min !== undefined) out = Math.max(min, out);
    if (max !== undefined) out = Math.min(max, out);
    return out;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      setDraft("");
      return;
    }
    const normalized = raw.replace(/^0+(\d)/, "$1");
    setDraft(normalized);
    const num = Number(normalized);
    if (!Number.isNaN(num) && Number.isFinite(num)) {
      onChange(clampInt(num));
    }
  };

  const handleBlur = () => {
    if (draft.trim() === "" || Number.isNaN(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const clamped = clampInt(Number(draft));
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <input
      type="number"
      min={min}
      max={max}
      aria-label={ariaLabel}
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
}
