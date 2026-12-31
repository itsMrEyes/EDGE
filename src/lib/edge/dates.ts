import { addDays, eachDayOfInterval, endOfWeek, format, startOfWeek } from "date-fns";
import type { DateFormat, WeekStart } from "@/lib/edge/types";

export function parseDay(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new Error(`Invalid date: ${iso}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`Invalid date: ${iso}`);
  }
  return date;
}

export function isDay(value: string): boolean {
  try {
    parseDay(value);
    return true;
  } catch {
    return false;
  }
}

export function formatDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayISO(now = new Date()): string {
  return formatDay(now);
}

export function shiftDay(iso: string, days: number): string {
  return formatDay(addDays(parseDay(iso), days));
}

export function formatDisplay(iso: string, kind: DateFormat): string {
  const date = parseDay(iso);
  if (kind === "iso") return iso;
  if (kind === "long") return format(date, "EEEE d MMMM yyyy");
  return format(date, "d MMM yyyy");
}

export function formatShort(iso: string): string {
  return format(parseDay(iso), "d MMM");
}

export function monthBounds(iso: string): { start: string; end: string; key: string } {
  const date = parseDay(iso);
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return { start: formatDay(start), end: formatDay(end), key: formatDay(start).slice(0, 7) };
}

export function yearBounds(iso: string): { start: string; end: string } {
  const year = parseDay(iso).getFullYear();
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function rangeFor(
  preset: "day" | "week" | "month" | "year" | "7" | "30",
  today: string,
  weekStartsOn: WeekStart,
): { from: string; to: string } {
  if (preset === "day") return { from: today, to: today };
  if (preset === "7") return { from: shiftDay(today, -6), to: today };
  if (preset === "30") return { from: shiftDay(today, -29), to: today };
  if (preset === "week") {
    const date = parseDay(today);
    return {
      from: formatDay(startOfWeek(date, { weekStartsOn })),
      to: formatDay(endOfWeek(date, { weekStartsOn })),
    };
  }
  if (preset === "year") {
    const bounds = yearBounds(today);
    return { from: bounds.start, to: bounds.end };
  }
  const bounds = monthBounds(today);
  return { from: bounds.start, to: bounds.end };
}

export function monthSeries(today: string, count: number): { key: string; label: string; start: string; end: string }[] {
  const anchor = parseDay(today);
  const months = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(anchor.getFullYear(), anchor.getMonth() - index, 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    months.push({
      key: formatDay(date).slice(0, 7),
      label: format(date, "MMM"),
      start: formatDay(date),
      end: formatDay(end),
    });
  }
  return months;
}

export function weekdayLabels(weekStartsOn: WeekStart): string[] {
  const base = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: 7 }, (_, index) => base[(weekStartsOn + index) % 7] ?? "");
}

export function monthGrid(anchor: string, weekStartsOn: WeekStart): { date: string; inMonth: boolean }[] {
  const date = parseDay(anchor);
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const start = startOfWeek(first, { weekStartsOn });
  const end = endOfWeek(last, { weekStartsOn });
  return eachDayOfInterval({ start, end }).map((day) => ({
    date: formatDay(day),
    inMonth: day.getMonth() === date.getMonth(),
  }));
}

export function eachDay(from: string, to: string): string[] {
  if (to < from) return [];
  return eachDayOfInterval({ start: parseDay(from), end: parseDay(to) }).map(formatDay);
}

export function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "HH:mm");
}
