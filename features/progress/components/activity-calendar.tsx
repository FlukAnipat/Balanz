"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Dumbbell, Footprints, Plus, Scale, Utensils } from "lucide-react";
import type { FormatKcal, OpenModal } from "@/features/balanz/types";
import { getDaySummary } from "@/lib/diary";
import { formatDate, formatNumber, offsetDate } from "@/lib/format";
import { localDate, type Store } from "@/lib/health";
import { calendarMarks, calendarMonthTotals, monthDays, moveDateByMonth, moveMonth } from "../lib/calendar";

const weekdays = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];

export function ActivityCalendar({ store, date, onSelect, onShowFood, formatKcal, open }: {
  store: Store; date: string; onSelect: (date: string) => void; onShowFood: () => void;
  formatKcal: FormatKcal; open: OpenModal;
}) {
  const today = localDate();
  const [month, setMonth] = useState(date.slice(0, 7));
  const grid = useRef<HTMLDivElement>(null);
  const focusRequested = useRef(false);
  const marks = useMemo(() => calendarMarks(store), [store]);
  const days = monthDays(month, today);
  const monthTotals = calendarMonthTotals(marks, month, today);
  const summary = getDaySummary(store, date);
  const weight = store.weights.find(entry => entry.date === date);
  const minutes = summary.exercises.reduce((total, exercise) => total + exercise.minutes, 0);
  const monthLabel = new Date(`${month}-01T12:00:00`).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
  const selectedLabel = new Date(date + "T12:00:00").toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long" });
  const focusDate = date.startsWith(month) ? date : month === today.slice(0, 7) ? today : `${month}-01`;
  const hasData = summary.entries.length > 0 || weight || summary.exercises.length > 0 || summary.stepDay || summary.water > 0;

  useEffect(() => { setMonth(date.slice(0, 7)); }, [date]);
  useEffect(() => {
    if (focusRequested.current) {
      const button = grid.current?.querySelector<HTMLButtonElement>(`button[data-date="${date}"]`);
      if (button) { button.focus(); focusRequested.current = false; }
    }
  }, [date, month]);

  function select(next: string, keyboard = false) {
    if (next > today) return;
    focusRequested.current = keyboard;
    setMonth(next.slice(0, 7));
    onSelect(next);
  }
  function navigateDay(event: KeyboardEvent<HTMLButtonElement>, current: string) {
    let next: string | undefined;
    const weekday = (new Date(current + "T12:00:00").getDay() + 6) % 7;
    if (event.key === "ArrowLeft") next = offsetDate(current, -1);
    if (event.key === "ArrowRight") next = offsetDate(current, 1);
    if (event.key === "ArrowUp") next = offsetDate(current, -7);
    if (event.key === "ArrowDown") next = offsetDate(current, 7);
    if (event.key === "Home") next = offsetDate(current, -weekday);
    if (event.key === "End") next = offsetDate(current, 6 - weekday);
    if (event.key === "PageUp") next = moveDateByMonth(current, -1);
    if (event.key === "PageDown") next = moveDateByMonth(current, 1);
    if (next) { event.preventDefault(); select(next, true); }
  }

  return (
    <section className="card progress-calendar" aria-label="ปฏิทินบันทึกสุขภาพ">
      <div className="card-heading"><div><h2><CalendarDays size={20}/>ปฏิทินสุขภาพ</h2><p className="calendar-subtitle">เลือกวันเพื่อดูบันทึก และสถิติย้อนหลังของวันนั้น</p></div><button className="text-button" onClick={() => select(today)}>กลับมาวันนี้ <ArrowRight size={15}/></button></div>
      <div className="calendar-layout">
        <div className="calendar-month">
          <div className="calendar-controls">
            <h3 aria-live="polite">{monthLabel}</h3>
            <div><button className="icon-button" aria-label="เดือนก่อนหน้า" onClick={() => setMonth(moveMonth(month, -1))}><ChevronLeft size={18}/></button><button className="icon-button" aria-label="เดือนถัดไป" disabled={month >= today.slice(0, 7)} onClick={() => setMonth(moveMonth(month, 1))}><ChevronRight size={18}/></button></div>
          </div>
          <div className="calendar-weekdays" aria-hidden="true">{weekdays.map(value => <span key={value}>{value}</span>)}</div>
          <div className="calendar-grid" ref={grid} role="group" aria-label={`เลือกวันใน${monthLabel}`}>
            {days.map(day => {
              const record = marks[day.date];
              const descriptions = [
                record?.foods ? `อาหาร ${record.foods} รายการ` : "",
                record?.weight ? "มีบันทึกน้ำหนัก" : "",
                record?.movement ? "มีบันทึกกิจกรรมหรือจำนวนก้าว" : "",
              ].filter(Boolean);
              return <button key={day.date} data-date={day.date} disabled={day.future}
                className={`calendar-day ${day.inMonth ? "" : "outside-month"} ${day.today ? "is-today" : ""} ${descriptions.length ? "has-records" : ""}`}
                aria-pressed={day.date === date} aria-current={day.today ? "date" : undefined}
                aria-label={`${formatDate(day.date)}${day.today ? " วันนี้" : ""} · ${descriptions.join(" · ") || "ไม่มีบันทึกอาหาร น้ำหนัก หรือกิจกรรม"}`}
                tabIndex={day.date === focusDate ? 0 : -1}
                onClick={() => select(day.date)} onKeyDown={event => navigateDay(event, day.date)}>
                <span className="calendar-day-number">{day.day}</span>
                <span className="calendar-day-markers" aria-hidden="true">
                  {Boolean(record?.foods) && <Utensils className="food-marker" size={10}/>}
                  {record?.weight && <Scale className="weight-marker" size={10}/>}
                  {record?.movement && <Footprints className="movement-marker" size={10}/>}
                </span>
              </button>;
            })}
          </div>
          <div className="calendar-legend"><span><Utensils className="food-marker" size={12}/>อาหาร</span><span><Scale className="weight-marker" size={12}/>น้ำหนัก</span><span><Footprints className="movement-marker" size={12}/>กิจกรรม / ก้าว</span></div>
          <p className="calendar-month-note">เดือนนี้มีบันทึกอาหาร {monthTotals.foodDays} วัน · น้ำหนัก {monthTotals.weightDays} วัน · กิจกรรม/ก้าว {monthTotals.movementDays} วัน</p>
        </div>
        <aside className="calendar-selected" aria-label="สรุปวันที่เลือก">
          <span className="calendar-detail-kicker">SELECTED DAY</span>
          <h3>{selectedLabel}</h3>
          <p className="calendar-detail-note">{hasData ? "ข้อมูลที่คุณบันทึกไว้ในวันนั้น" : "ยังไม่มีบันทึกของวันที่เลือก เริ่มเพิ่มข้อมูลได้เสมอ"}</p>
          <div className="calendar-day-summary">
            <div><span className="calendar-summary-icon"><Utensils size={17}/></span><div><span>อาหารที่บันทึก</span><strong>{summary.entries.length ? `${formatKcal(summary.totals.kcal)} kcal` : "ยังไม่ได้บันทึก"}</strong><small>{summary.entries.length ? `${summary.entries.length} รายการ · ${new Set(summary.entries.map(entry => entry.meal)).size} มื้อ` : "ไม่ถือว่าเป็นการกิน 0 แคล"}</small></div></div>
            <div><span className="calendar-summary-icon"><Scale size={17}/></span><div><span>น้ำหนักในวันนี้</span><strong>{weight ? `${weight.value} กก.` : "ยังไม่ได้บันทึก"}</strong></div></div>
            <div><span className="calendar-summary-icon"><Dumbbell size={17}/></span><div><span>ออกกำลังกาย</span><strong>{summary.exercises.length ? `${minutes} นาที` : "ยังไม่ได้บันทึก"}</strong></div></div>
            <div><span className="calendar-summary-icon"><Footprints size={17}/></span><div><span>จำนวนก้าว</span><strong>{summary.stepDay ? `${formatNumber(summary.stepDay.steps)} ก้าว` : "ยังไม่มีข้อมูล"}</strong></div></div>
          </div>
          <button className="button primary full" onClick={onShowFood}>ดู / บันทึกอาหารวันที่เลือก <ArrowRight size={16}/></button>
          <button className="text-button calendar-add-weight" onClick={() => open("weight")}><Plus size={15}/>บันทึกน้ำหนักวันที่เลือก</button>
          <p className="calendar-disclaimer">วันว่างหมายถึงไม่มีบันทึก ไม่ใช่สุขภาพไม่ดี และข้อมูลอาหารอาจยังไม่ครบทุกมื้อ</p>
        </aside>
      </div>
    </section>
  );
}
