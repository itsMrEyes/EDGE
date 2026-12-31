import { monthBounds, shiftDay } from "./dates.ts";
import type { Budget, Challenge, JournalEntry, Task, Transaction } from "./types.ts";

function stamp(day: string, hour = 9): string {
  return `${day}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

export function buildSample(today: string): {
  tasks: Task[];
  txns: Transaction[];
  budgets: Budget[];
  challenges: Challenge[];
  entries: JournalEntry[];
} {
  const month = monthBounds(today);
  const previous = monthBounds(shiftDay(month.start, -1));
  const day = (offset: number) => shiftDay(today, offset);
  const walkAnchor = day(-6);
  const walkCompletions = [day(-6), day(-5), day(-4), day(-2), day(-1)];

  const tasks: Task[] = [
    {
      id: "sample-task-plan",
      title: "Review the weekly plan",
      description: "Sample. Look at what is due and move anything that no longer matters.",
      priority: "high",
      status: "open",
      due: today,
      start: null,
      category: "Work",
      tags: ["sample"],
      recurrence: null,
      completions: [],
      skips: [],
      completedAt: null,
      completedOn: null,
      archivedOn: null,
      createdAt: stamp(day(-2)),
      updatedAt: stamp(day(-2)),
      origin: "sample",
    },
    {
      id: "sample-task-bill",
      title: "Pay the electricity bill",
      description: "Sample. Due today.",
      priority: "medium",
      status: "open",
      due: today,
      start: null,
      category: "Finance",
      tags: ["sample"],
      recurrence: null,
      completions: [],
      skips: [],
      completedAt: null,
      completedOn: null,
      archivedOn: null,
      createdAt: stamp(day(-4)),
      updatedAt: stamp(day(-4)),
      origin: "sample",
    },
    {
      id: "sample-task-contract",
      title: "Send the contract revision",
      description: "Sample. This one is overdue.",
      priority: "high",
      status: "open",
      due: day(-2),
      start: null,
      category: "Work",
      tags: ["sample"],
      recurrence: null,
      completions: [],
      skips: [],
      completedAt: null,
      completedOn: null,
      archivedOn: null,
      createdAt: stamp(day(-8)),
      updatedAt: stamp(day(-8)),
      origin: "sample",
    },
    {
      id: "sample-task-dentist",
      title: "Book a dentist appointment",
      description: "Sample.",
      priority: "low",
      status: "open",
      due: day(4),
      start: null,
      category: "Health",
      tags: ["sample"],
      recurrence: null,
      completions: [],
      skips: [],
      completedAt: null,
      completedOn: null,
      archivedOn: null,
      createdAt: stamp(day(-1)),
      updatedAt: stamp(day(-1)),
      origin: "sample",
    },
    {
      id: "sample-task-walk",
      title: "Morning walk",
      description: "Sample. Repeats daily. One earlier day was skipped.",
      priority: "medium",
      status: "open",
      due: walkAnchor,
      start: walkAnchor,
      category: "Health",
      tags: ["sample"],
      recurrence: { freq: "daily", interval: 1, anchor: walkAnchor },
      completions: walkCompletions,
      skips: [day(-3)],
      completedAt: null,
      completedOn: null,
      archivedOn: null,
      createdAt: stamp(walkAnchor, 6),
      updatedAt: stamp(day(-1), 7),
      origin: "sample",
    },
    {
      id: "sample-task-done",
      title: "Submit expense notes",
      description: "Sample. Completed yesterday.",
      priority: "medium",
      status: "done",
      due: day(-1),
      start: null,
      category: "Finance",
      tags: ["sample"],
      recurrence: null,
      completions: [],
      skips: [],
      completedAt: stamp(day(-1), 16),
      completedOn: day(-1),
      archivedOn: null,
      createdAt: stamp(day(-3)),
      updatedAt: stamp(day(-1), 16),
      origin: "sample",
    },
    {
      id: "sample-task-ideas",
      title: "Capture ideas for next quarter",
      description: "Sample. No date yet.",
      priority: "low",
      status: "open",
      due: null,
      start: null,
      category: "Work",
      tags: ["sample"],
      recurrence: null,
      completions: [],
      skips: [],
      completedAt: null,
      completedOn: null,
      archivedOn: null,
      createdAt: stamp(day(-5)),
      updatedAt: stamp(day(-5)),
      origin: "sample",
    },
  ];

  const txns: Transaction[] = [
    txn("salary-now", "income", 48_000_000, month.start, "Salary", "Monthly salary", "Transfer"),
    txn("salary-prev", "income", 48_000_000, previous.start, "Salary", "Previous month salary", "Transfer"),
    txn("freelance", "income", 6_500_000, day(-3) < month.start ? month.start : day(-3), "Freelance", "Sample project", "Transfer"),
    txn("groceries", "expense", 4_200_000, day(-1) < month.start ? month.start : day(-1), "Food", "Groceries", "Card"),
    txn("dining", "expense", 5_000_000, day(-4) < month.start ? month.start : day(-4), "Food", "Dining out", "Card"),
    txn("metro", "expense", 1_200_000, day(-2) < month.start ? month.start : day(-2), "Transport", "Transit card", "Wallet"),
    txn("rent", "expense", 18_000_000, month.start, "Housing", "Rent", "Transfer"),
    txn("subs", "expense", 450_000, day(-6) < month.start ? month.start : day(-6), "Subscriptions", "Software", "Card"),
    txn("food-prev", "expense", 7_100_000, previous.end, "Food", "Previous month food", "Card"),
    txn("rent-prev", "expense", 18_000_000, previous.start, "Housing", "Previous rent", "Transfer"),
  ];

  const budgets: Budget[] = [
    { id: "sample-budget-food", category: "Food", limit: 8_000_000, origin: "sample" },
    { id: "sample-budget-transport", category: "Transport", limit: 3_000_000, origin: "sample" },
  ];

  const challenges: Challenge[] = [
    {
      id: "sample-challenge-read",
      title: "Read 12 books",
      description: "Sample. A year of reading, measured in finished books.",
      start: `${today.slice(0, 4)}-01-01`,
      end: `${today.slice(0, 4)}-12-31`,
      measure: "total",
      target: 1200,
      unit: "books",
      status: "active",
      logs: [
        { date: day(-20), value: 100, note: "Finished one book" },
        { date: day(-8), value: 100, note: "Finished another" },
      ].filter((log) => log.date >= `${today.slice(0, 4)}-01-01`),
      createdAt: stamp(`${today.slice(0, 4)}-01-01`),
      updatedAt: stamp(day(-8)),
      origin: "sample",
    },
    {
      id: "sample-challenge-walk",
      title: "Walk 30 minutes",
      description: "Sample. A day counts when you log at least 30 minutes.",
      start: walkAnchor,
      end: day(21),
      measure: "daily",
      target: 3000,
      unit: "minutes",
      status: "active",
      logs: walkCompletions.map((date) => ({ date, value: 3000, note: "" })),
      createdAt: stamp(walkAnchor),
      updatedAt: stamp(day(-1)),
      origin: "sample",
    },
  ];

  const entries: JournalEntry[] = [
    {
      id: "sample-entry-today",
      date: today,
      title: "A quieter morning",
      body: "Sample entry. The useful part of today is the contract revision I have been postponing. I will send it before lunch and leave the evening free.",
      tags: ["sample"],
      category: "Reflection",
      createdAt: stamp(today, 8),
      updatedAt: stamp(today, 8),
      origin: "sample",
    },
    {
      id: "sample-entry-yesterday",
      date: day(-1),
      title: "Expense notes are in",
      body: "Sample entry. Submitted the notes. Food spending is higher than I wanted this month, mostly dining rather than groceries.",
      tags: ["sample", "money"],
      category: "Work",
      createdAt: stamp(day(-1), 18),
      updatedAt: stamp(day(-1), 18),
      origin: "sample",
    },
  ];

  return { tasks, txns, budgets, challenges, entries };
}

function txn(
  id: string,
  kind: "income" | "expense",
  amount: number,
  date: string,
  category: string,
  note: string,
  method: string,
): Transaction {
  return {
    id: `sample-txn-${id}`,
    kind,
    amount,
    date,
    category,
    note: `Sample. ${note}`,
    method,
    tags: ["sample"],
    createdAt: stamp(date, 12),
    updatedAt: stamp(date, 12),
    origin: "sample",
  };
}
