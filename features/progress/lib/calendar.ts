import type { Store } from "@/lib/health";
import { offsetDate } from "@/lib/format";

export type CalendarMarks = { foods: number; weight: boolean; movement: boolean };

export function moveMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T12:00:00`);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function moveDateByMonth(date: string, offset: number) {
  const month = moveMonth(date.slice(0, 7), offset);
  const lastDay = new Date(`${month}-01T12:00:00`);
  lastDay.setMonth(lastDay.getMonth() + 1, 0);
  return `${month}-${String(Math.min(Number(date.slice(8)), lastDay.getDate())).padStart(2, "0")}`;
}

// Monday-first grid with real local-calendar dates, including adjacent-month cells.
export function monthDays(month: string, today: string) {
  const first = `${month}-01`;
  const mondayOffset = (new Date(first + "T12:00:00").getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    const date = offsetDate(first, index - mondayOffset);
    return { date, day: Number(date.slice(8)), inMonth: date.startsWith(month), today: date === today, future: date > today };
  });
}

export function calendarMarks(store: Store) {
  const index: Record<string, CalendarMarks> = {};
  function day(date: string) { return index[date] ||= { foods: 0, weight: false, movement: false }; }
  for (const entry of store.entries) day(entry.date).foods++;
  for (const entry of store.weights) day(entry.date).weight = true;
  for (const entry of store.exercises) day(entry.date).movement = true;
  // A recorded zero is still a real imported/manual daily total, not missing data.
  for (const entry of Object.values(store.steps)) day(entry.date).movement = true;
  return index;
}

export function calendarMonthTotals(index: Record<string, CalendarMarks>, month: string, today: string) {
  return Object.entries(index).filter(([date]) => date.startsWith(month) && date <= today).reduce((total, [, marks]) => ({
    foodDays: total.foodDays + Number(marks.foods > 0),
    weightDays: total.weightDays + Number(marks.weight),
    movementDays: total.movementDays + Number(marks.movement),
  }), { foodDays: 0, weightDays: 0, movementDays: 0 });
}
