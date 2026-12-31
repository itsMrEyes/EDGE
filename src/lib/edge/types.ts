export type Priority = "low" | "medium" | "high";
export type TaskStatus = "open" | "done" | "archived";
export type RecurrenceFreq = "daily" | "weekly" | "monthly";
export type Origin = "user" | "sample";
export type WidgetId = "next" | "money" | "week" | "pulse" | "challenges";

export const WIDGET_IDS: WidgetId[] = ["next", "money", "week", "pulse", "challenges"];

export const WIDGET_LABELS: Record<WidgetId, string> = {
  next: "Next actions",
  money: "Money",
  week: "This week",
  pulse: "Consistency",
  challenges: "Challenges",
};

export interface Recurrence {
  freq: RecurrenceFreq;
  interval: number;
  anchor: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  due: string | null;
  start: string | null;
  category: string;
  tags: string[];
  recurrence: Recurrence | null;
  completions: string[];
  skips: string[];
  completedAt: string | null;
  completedOn: string | null;
  archivedOn: string | null;
  createdAt: string;
  updatedAt: string;
  origin: Origin;
}

export interface Transaction {
  id: string;
  kind: "income" | "expense";
  amount: number;
  date: string;
  category: string;
  note: string;
  method: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  origin: Origin;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  origin: Origin;
}

export type ChallengeMeasure = "total" | "daily";
export type ChallengeStatus = "active" | "paused" | "completed";

export interface ChallengeLog {
  date: string;
  value: number;
  note: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  start: string;
  end: string;
  measure: ChallengeMeasure;
  target: number;
  unit: string;
  status: ChallengeStatus;
  logs: ChallengeLog[];
  createdAt: string;
  updatedAt: string;
  origin: Origin;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  body: string;
  tags: string[];
  category: string;
  createdAt: string;
  updatedAt: string;
  origin: Origin;
}

export interface WidgetPref {
  id: WidgetId;
  visible: boolean;
}

export type DateFormat = "medium" | "long" | "iso";
export type WeekStart = 0 | 1 | 6;

export interface Prefs {
  theme: "light" | "dark";
  name: string;
  currencyCode: string;
  currencySymbol: string;
  currencyPosition: "prefix" | "suffix";
  decimals: number;
  grouping: boolean;
  weekStartsOn: WeekStart;
  dateFormat: DateFormat;
  widgets: WidgetPref[];
  welcomed: boolean;
}

export interface EdgeData {
  tasks: Task[];
  txns: Transaction[];
  budgets: Budget[];
  challenges: Challenge[];
  entries: JournalEntry[];
  prefs: Prefs;
  sidebarCompact: boolean;
}

export const TASK_CATEGORIES = ["Work", "Personal", "Health", "Finance", "Home", "Learning"];
export const EXPENSE_CATEGORIES = [
  "Food",
  "Housing",
  "Transport",
  "Utilities",
  "Health",
  "Shopping",
  "Subscriptions",
  "Education",
  "Other",
];
export const INCOME_CATEGORIES = ["Salary", "Freelance", "Business", "Gift", "Other"];
export const PAYMENT_METHODS = ["Cash", "Card", "Transfer", "Wallet"];
export const JOURNAL_CATEGORIES = ["Journal", "Reflection", "Work", "Personal"];
export const JOURNAL_PROMPTS = [
  "What mattered today?",
  "What got in the way?",
  "What will I do differently tomorrow?",
];

export const CURRENCY_PRESETS = [
  { code: "IRT", symbol: "تومان", position: "suffix" as const, decimals: 0, label: "Iranian Toman" },
  { code: "IRR", symbol: "ریال", position: "suffix" as const, decimals: 0, label: "Iranian Rial" },
  { code: "USD", symbol: "$", position: "prefix" as const, decimals: 2, label: "US Dollar" },
  { code: "EUR", symbol: "€", position: "prefix" as const, decimals: 2, label: "Euro" },
  { code: "GBP", symbol: "£", position: "prefix" as const, decimals: 2, label: "British Pound" },
];

export type Composer =
  | { kind: "task"; id?: string }
  | { kind: "txn"; id?: string; txnKind?: "income" | "expense" }
  | { kind: "entry"; id?: string }
  | { kind: "challenge"; id?: string }
  | null;
