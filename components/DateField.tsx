"use client";

import { useEffect, useId, useRef, useState } from "react";
import { addDays, addMonths, dayOf, monthGrid, monthKey, parts, spellDay } from "@/lib/calendar";
import { today } from "@/lib/shelf";
import { IconCalendar, IconChevron } from "./icons";

const WEEK = ["日", "一", "二", "三", "四", "五", "六"];

/**
 * 日期欄位：外觀同輸入框，點開是月曆。點上面的年月可以直接跳月份與年份。
 * 鍵盤：方向鍵移動、PageUp / PageDown 換月、Enter 選、Esc 關。
 */
export default function DateField({
  label,
  value,
  onChange,
  align = "left",
}: {
  label: string;
  /** YYYY-MM-DD；空字串代表沒有。 */
  value: string;
  onChange: (v: string) => void;
  /** 月曆靠欄位的哪一側對齊。 */
  align?: "left" | "right";
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [months, setMonths] = useState(false);
  /** 鍵盤目前停在哪一天，月曆就顯示那個月。 */
  const [cursor, setCursor] = useState("");
  /** 只有用鍵盤移動或剛打開時才把焦點搬到那一天，按換月箭頭時焦點留在箭頭上。 */
  const follow = useRef(false);

  function toggle() {
    if (!open) {
      setCursor(value || today());
      setMonths(false);
      follow.current = true;
    }
    setOpen(!open);
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function choose(d: string) {
    onChange(d);
    close();
  }

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector(".cal")?.scrollIntoView({ block: "nearest" });
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  useEffect(() => {
    if (!open || !follow.current) return;
    follow.current = false;
    root.current?.querySelector<HTMLElement>(".cal-day[tabindex='0']")?.focus({ preventScroll: true });
  }, [open, cursor]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) return;
    if (e.key === "Escape") {
      // 只關月曆，不要連整個視窗一起關
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (!(e.target as HTMLElement).classList.contains("cal-day")) return;
    const next: Record<string, () => string> = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
    };
    if (!next[e.key]) return;
    e.preventDefault();
    follow.current = true;
    setCursor(next[e.key]());
  }

  const { year, month } = parts(cursor || today());
  const step = months ? 12 : 1;

  return (
    <div
      className="datefield"
      ref={root}
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id}>{label}</label>
      <button
        id={id}
        ref={trigger}
        type="button"
        className={"date-trigger" + (open ? " is-open" : "")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}：${value ? spellDay(value) : "還沒選"}`}
        onClick={toggle}
      >
        <span className={value ? "v" : "v empty"}>{value || "選擇日期"}</span>
        <IconCalendar size={16} />
      </button>

      {open && (
        <div className={`cal ${align}`} role="dialog" aria-label={`選擇${label}`}>
          <div className="cal-head">
            <button type="button" className="cal-nav prev" aria-label={months ? "上一年" : "上個月"} onClick={() => setCursor(addMonths(cursor, -step))}>
              <IconChevron size={16} />
            </button>
            <button type="button" className="cal-title" aria-expanded={months} onClick={() => setMonths(!months)}>
              <span aria-live="polite">{months ? `${year} 年` : `${year} 年 ${month} 月`}</span>
            </button>
            <button type="button" className="cal-nav next" aria-label={months ? "下一年" : "下個月"} onClick={() => setCursor(addMonths(cursor, step))}>
              <IconChevron size={16} />
            </button>
          </div>

          {months ? (
            <div className="cal-months">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={value.startsWith(monthKey(year, m)) ? "on" : ""}
                  onClick={() => {
                    follow.current = true;
                    setCursor(dayOf(year, m, 1));
                    setMonths(false);
                  }}
                >
                  {m} 月
                </button>
              ))}
            </div>
          ) : (
            <div className="cal-grid">
              {WEEK.map((w) => (
                <span key={w} className="cal-week" aria-hidden>
                  {w}
                </span>
              ))}
              {monthGrid(year, month).map((d) => (
                <button
                  key={d}
                  type="button"
                  tabIndex={d === cursor ? 0 : -1}
                  className={
                    "cal-day" +
                    (parts(d).month === month ? "" : " out") +
                    (d === today() ? " today" : "") +
                    (d === value ? " on" : "")
                  }
                  aria-label={spellDay(d)}
                  aria-pressed={d === value}
                  aria-current={d === today() ? "date" : undefined}
                  onClick={() => choose(d)}
                >
                  {parts(d).day}
                </button>
              ))}
            </div>
          )}

          <div className="cal-foot">
            <button type="button" className="btn ghost small" onClick={() => choose("")} disabled={!value}>
              清除
            </button>
            <button type="button" className="btn ghost small" onClick={() => choose(today())}>
              今天
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
