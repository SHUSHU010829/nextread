"use client";

import { useId } from "react";
import type { SegOption } from "./Seg";

/**
 * 表單裡的單選：每個選項是一格按鈕，選中的那格有底色、外框和實心圓點。
 * 切換檢視或篩選用 Seg（底線式），要「填一個答案」才用這個。
 */
export default function Choice<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const name = useId();
  return (
    <div className="choice" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.value} className={o.value === value ? "on" : ""}>
          <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span className="dot" aria-hidden />
          {o.label}
        </label>
      ))}
    </div>
  );
}
