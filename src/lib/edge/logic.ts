import { eachDay, monthBounds, shiftDay } from "./dates.ts";
import type { Challenge, Task, Transaction } from "@/lib/edge/types";

const LOOKBACK_DAYS = 1100;

export interface Occurrence {
  date: string | null;
  state: "open" | "overdue" | "upcoming" | "done" | "archived" | "unscheduled";
}

export interface PlannedItem {
  taskId: string;
  title: string;
  date: string;
  outcome: "completed" | "missed" | "open" | "upcoming" | "skipped";
  late: boolean;
}

export function addInterval(iso: string, freq: "daily" | "weekly" | "monthly", interval: number): string {
  const date = iso.split("-").map(Number);
  const year = date[0] ?? 1970;
  const month = date[1] ?? 1;
  const day = date[2] ?? 1;
  if (freq === "monthly") {
    const targetMonthIndex = month - 1 + interval;
    const target = new Date(year, targetMonthIndex, 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, last));
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, "0");
    const d = String(target.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const span = freq === "weekly" ? interval * 7 : interval;
  return shiftDay(iso, span);
}

export function occurrenceDates(
  recurrence: { freq: "daily" | "weekly" | "monthly"; interval: number; anchor: string },
  from: string,
  to: string,
): string[] {
  if (to < from || recurrence.anchor > to || recurrence.interval < 1) return [];
  let cursor = recurrence.anchor;
  if (cursor < from) {
    if (recurrence.freq === "monthly") {
      const start = from.split("-").map(Number);
      const anchor = recurrence.anchor.split("-").map(Number);
      const months =
        ((start[0] ?? 0) - (anchor[0] ?? 0)) * 12 + ((start[1] ?? 1) - (anchor[1] ?? 1));
      const steps = Math.max(0, Math.floor(months / recurrence.interval) - 1);
      cursor = recurrence.anchor;
      for (let index = 0; index < steps; index += 1) {
        cursor = addInterval(cursor, recurrence.freq, recurrence.interval);
      }
    } else {
      const fromDate = from.split("-").map(Number);
      const anchorDate = recurrence.anchor.split("-").map(Number);
      const fromUtc = Date.UTC(fromDate[0] ?? 1970, (fromDate[1] ?? 1) - 1, fromDate[2] ?? 1);
      const anchorUtc = Date.UTC(anchorDate[0] ?? 1970, (anchorDate[1] ?? 1) - 1, anchorDate[2] ?? 1);
      const diffDays = Math.floor((fromUtc - anchorUtc) / 86_400_000);
      const span = recurrence.freq === "weekly" ? recurrence.interval * 7 : recurrence.interval;
      const steps = Math.max(0, Math.floor(diffDays / span));
      cursor = shiftDay(recurrence.anchor, steps * span);
    }
    let guard = 0;
    while (cursor < from && guard < 40) {
      const next = addInterval(cursor, recurrence.freq, recurrence.interval);
      if (next <= cursor) break;
      cursor = next;
      guard += 1;
    }
  }
  const dates: string[] = [];
  let guard = 0;
  while (cursor <= to && guard < 2000) {
    if (cursor >= from) dates.push(cursor);
    const next = addInterval(cursor, recurrence.freq, recurrence.interval);
    if (next <= cursor) break;
    cursor = next;
    guard += 1;
  }
  return dates;
}

function occurrenceKept(task: Task, date: string): boolean {
  if (!task.archivedOn) return true;
  if (date < task.archivedOn) return true;
  return date === task.archivedOn && task.completions.includes(date);
}

export function missedDates(task: Task, today: string): string[] {
  if (!task.recurrence || task.status === "archived") return [];
  return occurrenceDates(task.recurrence, shiftDay(today, -LOOKBACK_DAYS), shiftDay(today, -1)).filter(
    (date) => occurrenceKept(task, date) && !task.completions.includes(date) && !task.skips.includes(date),
  );
}

export function relevantOccurrence(task: Task, today: string): Occurrence {
  if (task.status === "archived") return { date: task.due, state: "archived" };
  if (!task.recurrence) {
    if (task.status === "done") return { date: task.due, state: "done" };
    if (!task.due) return { date: null, state: "unscheduled" };
    if (task.start && task.due < task.start) return { date: task.due, state: "unscheduled" };
    if (task.due < today) return { date: task.due, state: "overdue" };
    if (task.due === today) return { date: task.due, state: "open" };
    return { date: task.due, state: "upcoming" };
  }
  const past = occurrenceDates(task.recurrence, shiftDay(today, -LOOKBACK_DAYS), today).filter((date) =>
    occurrenceKept(task, date),
  );
  for (const date of past) {
    if (task.completions.includes(date) || task.skips.includes(date)) continue;
    if (date < today) return { date, state: "overdue" };
    return { date, state: "open" };
  }
  const upcoming = occurrenceDates(task.recurrence, shiftDay(today, 1), shiftDay(today, 800)).find(
    (date) => occurrenceKept(task, date) && !task.completions.includes(date) && !task.skips.includes(date),
  );
  if (upcoming) return { date: upcoming, state: "upcoming" };
  return { date: null, state: "done" };
}

export function plannedItems(tasks: Task[], from: string, to: string, today: string): PlannedItem[] {
  const items: PlannedItem[] = [];
  for (const task of tasks) {
    if (task.recurrence) {
      const dates = occurrenceDates(task.recurrence, from, to).filter((date) => occurrenceKept(task, date));
      for (const date of dates) {
        const completed = task.completions.includes(date);
        const skipped = task.skips.includes(date);
        let outcome: PlannedItem["outcome"];
        if (completed) outcome = "completed";
        else if (skipped) outcome = "skipped";
        else if (date > today) outcome = "upcoming";
        else if (date < today) outcome = "missed";
        else outcome = "open";
        items.push({
          taskId: task.id,
          title: task.title,
          date,
          outcome,
          late: completed && Boolean(task.completedOn && task.completedOn > date),
        });
      }
      continue;
    }
    if (task.status === "archived") {
      if (task.completedOn && task.completedOn >= from && task.completedOn <= to) {
        items.push({
          taskId: task.id,
          title: task.title,
          date: task.due && task.due >= from && task.due <= to ? task.due : task.completedOn,
          outcome: "completed",
          late: Boolean(task.due && task.completedOn > task.due),
        });
      }
      continue;
    }
    if (!task.due || task.due < from || task.due > to) continue;
    let outcome: PlannedItem["outcome"];
    if (task.status === "done") outcome = "completed";
    else if (task.due > today) outcome = "upcoming";
    else if (task.due < today) outcome = "missed";
    else outcome = "open";
    items.push({
      taskId: task.id,
      title: task.title,
      date: task.due,
      outcome,
      late: task.status === "done" && Boolean(task.completedOn && task.completedOn > task.due),
    });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export interface RateSummary {
  completed: number;
  missed: number;
  open: number;
  skipped: number;
  upcoming: number;
  due: number;
  rate: number | null;
}

export function rateSummary(items: PlannedItem[]): RateSummary {
  const summary = { completed: 0, missed: 0, open: 0, skipped: 0, upcoming: 0, due: 0, rate: null as number | null };
  for (const item of items) summary[item.outcome] += 1;
  summary.due = summary.completed + summary.missed + summary.open + summary.skipped;
  summary.rate = summary.due === 0 ? null : summary.completed / summary.due;
  return summary;
}

export function completionDays(tasks: Task[]): Set<string> {
  const days = new Set<string>();
  for (const task of tasks) {
    if (task.recurrence) {
      for (const date of task.completions) days.add(date);
    } else if (task.status !== "open" && task.completedOn) {
      days.add(task.completedOn);
    }
  }
  return days;
}

export function completionStreak(tasks: Task[], today: string): { days: number; ending: string | null } {
  const days = completionDays(tasks);
  let cursor = days.has(today) ? today : shiftDay(today, -1);
  if (!days.has(cursor)) return { days: 0, ending: null };
  const ending = cursor;
  let count = 0;
  while (days.has(cursor) && count < 5000) {
    count += 1;
    cursor = shiftDay(cursor, -1);
  }
  return { days: count, ending };
}

export function completionSeries(tasks: Task[], from: string, to: string): { date: string; count: number }[] {
  const days = eachDay(from, to);
  const counts = new Map(days.map((day) => [day, 0]));
  for (const task of tasks) {
    if (task.recurrence) {
      for (const date of task.completions) {
        if (counts.has(date)) counts.set(date, (counts.get(date) ?? 0) + 1);
      }
    } else if (task.completedOn && counts.has(task.completedOn) && task.status !== "open") {
      counts.set(task.completedOn, (counts.get(task.completedOn) ?? 0) + 1);
    }
  }
  return days.map((date) => ({ date, count: counts.get(date) ?? 0 }));
}

export function consistency(tasks: Task[], from: string, to: string, today: string): { activeDays: number; elapsed: number; rate: number | null } {
  const end = to < today ? to : today;
  if (end < from) return { activeDays: 0, elapsed: 0, rate: null };
  const days = eachDay(from, end);
  const completed = completionDays(tasks);
  const activeDays = days.filter((day) => completed.has(day)).length;
  return { activeDays, elapsed: days.length, rate: days.length === 0 ? null : activeDays / days.length };
}

export function sumAmount(txns: Transaction[], kind: "income" | "expense", from?: string, to?: string): number {
  return txns.reduce((total, txn) => {
    if (txn.kind !== kind) return total;
    if (from && txn.date < from) return total;
    if (to && txn.date > to) return total;
    return total + txn.amount;
  }, 0);
}

export function balance(txns: Transaction[]): number {
  return sumAmount(txns, "income") - sumAmount(txns, "expense");
}

export interface BudgetStatus {
  id: string;
  category: string;
  limit: number;
  spent: number;
  remaining: number;
  ratio: number | null;
}

export function budgetStatus(budgets: { id: string; category: string; limit: number }[], txns: Transaction[], today: string): BudgetStatus[] {
  const bounds = monthBounds(today);
  return budgets.map((budget) => {
    const spent = txns.reduce((total, txn) => {
      if (txn.kind !== "expense" || txn.category !== budget.category) return total;
      if (txn.date < bounds.start || txn.date > bounds.end) return total;
      return total + txn.amount;
    }, 0);
    return {
      id: budget.id,
      category: budget.category,
      limit: budget.limit,
      spent,
      remaining: budget.limit - spent,
      ratio: budget.limit > 0 ? spent / budget.limit : null,
    };
  });
}

export function categoryTotals(
  txns: Transaction[],
  kind: "income" | "expense",
  from: string,
  to: string,
): { category: string; amount: number }[] {
  const totals = new Map<string, number>();
  for (const txn of txns) {
    if (txn.kind !== kind || txn.date < from || txn.date > to) continue;
    totals.set(txn.category, (totals.get(txn.category) ?? 0) + txn.amount);
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
}

export interface ChallengeProgress {
  current: number;
  target: number;
  ratio: number | null;
  elapsedDays: number;
  label: string;
}

export function challengeProgress(challenge: Challenge, today: string): ChallengeProgress {
  const sum = challenge.logs.reduce((total, log) => total + log.value, 0);
  if (challenge.measure === "total") {
    return {
      current: sum,
      target: challenge.target,
      ratio: challenge.target > 0 ? sum / challenge.target : null,
      elapsedDays: 0,
      label: "total",
    };
  }
  const end = challenge.end < today ? challenge.end : today;
  if (challenge.start > today) {
    return { current: 0, target: 0, ratio: null, elapsedDays: 0, label: "daily" };
  }
  const days = eachDay(challenge.start, end);
  const logs = new Map(challenge.logs.map((log) => [log.date, log.value]));
  const met = days.filter((day) => (logs.get(day) ?? 0) >= challenge.target).length;
  return {
    current: met,
    target: days.length,
    ratio: days.length === 0 ? null : met / days.length,
    elapsedDays: days.length,
    label: "daily",
  };
}

export interface Notice {
  id: string;
  tone: "neutral" | "coral";
  title: string;
  detail: string;
  href: string;
}

export function notices(
  tasks: Task[],
  txns: Transaction[],
  budgets: { id: string; category: string; limit: number }[],
  challenges: Challenge[],
  today: string,
): Notice[] {
  const items: Notice[] = [];
  const overdue = tasks.filter((task) => relevantOccurrence(task, today).state === "overdue");
  if (overdue.length > 0) {
    items.push({
      id: "overdue",
      tone: "coral",
      title: overdue.length === 1 ? "1 task is overdue" : `${overdue.length} tasks are overdue`,
      detail: overdue[0]?.title ?? "",
      href: "/tasks",
    });
  }
  for (const budget of budgetStatus(budgets, txns, today)) {
    if (budget.remaining < 0) {
      items.push({
        id: `budget-${budget.id}`,
        tone: "coral",
        title: `${budget.category} is over budget`,
        detail: "Spending passed this month's limit.",
        href: "/finance",
      });
    }
  }
  for (const challenge of challenges) {
    if (challenge.status !== "active") continue;
    if (challenge.end < today) {
      items.push({
        id: `challenge-end-${challenge.id}`,
        tone: "neutral",
        title: `${challenge.title} has ended`,
        detail: "Mark it complete or extend the dates.",
        href: "/challenges",
      });
    } else if (challenge.end <= shiftDay(today, 3)) {
      items.push({
        id: `challenge-soon-${challenge.id}`,
        tone: "neutral",
        title: `${challenge.title} ends soon`,
        detail: `Ends ${challenge.end}.`,
        href: "/challenges",
      });
    }
  }
  return items;
}

export function hasSample(data: {
  tasks: { origin: string }[];
  txns: { origin: string }[];
  budgets: { origin: string }[];
  challenges: { origin: string }[];
  entries: { origin: string }[];
}): boolean {
  return (
    data.tasks.some((item) => item.origin === "sample") ||
    data.txns.some((item) => item.origin === "sample") ||
    data.budgets.some((item) => item.origin === "sample") ||
    data.challenges.some((item) => item.origin === "sample") ||
    data.entries.some((item) => item.origin === "sample")
  );
}
