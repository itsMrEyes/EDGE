import { z } from "zod";
import { mergePrefs } from "./prefs.ts";
import type { EdgeData } from "./types.ts";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const origin = z.enum(["user", "sample"]);

const TaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(5000),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["open", "done", "archived"]),
  due: day.nullable(),
  start: day.nullable(),
  category: z.string().max(80),
  tags: z.array(z.string().max(40)).max(20),
  recurrence: z
    .object({
      freq: z.enum(["daily", "weekly", "monthly"]),
      interval: z.number().int().min(1).max(99),
      anchor: day,
    })
    .nullable(),
  completions: z.array(day).max(5000),
  skips: z.array(day).max(5000),
  completedAt: z.string().nullable(),
  completedOn: day.nullable(),
  archivedOn: day.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  origin,
});

const TxnSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["income", "expense"]),
  amount: z.number().int().positive(),
  date: day,
  category: z.string().min(1).max(80),
  note: z.string().max(500),
  method: z.string().max(40),
  tags: z.array(z.string().max(40)).max(20),
  createdAt: z.string(),
  updatedAt: z.string(),
  origin,
});

const BudgetSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1).max(80),
  limit: z.number().int().positive(),
  origin,
});

const ChallengeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(5000),
  start: day,
  end: day,
  measure: z.enum(["total", "daily"]),
  target: z.number().int().positive(),
  unit: z.string().min(1).max(40),
  status: z.enum(["active", "paused", "completed"]),
  logs: z
    .array(
      z.object({
        date: day,
        value: z.number().int().nonnegative(),
        note: z.string().max(300),
      }),
    )
    .max(5000),
  createdAt: z.string(),
  updatedAt: z.string(),
  origin,
});

const EntrySchema = z.object({
  id: z.string().min(1),
  date: day,
  title: z.string().max(200),
  body: z.string().max(100_000),
  tags: z.array(z.string().max(40)).max(20),
  category: z.string().max(80),
  createdAt: z.string(),
  updatedAt: z.string(),
  origin,
});

const DataSchema = z.object({
  tasks: z.array(TaskSchema),
  txns: z.array(TxnSchema),
  budgets: z.array(BudgetSchema),
  challenges: z.array(ChallengeSchema),
  entries: z.array(EntrySchema),
  prefs: z.unknown().optional(),
  sidebarCompact: z.boolean().optional(),
});

export interface BackupFile {
  app: "EDGE";
  version: 1;
  exportedAt: string;
  tasks: EdgeData["tasks"];
  txns: EdgeData["txns"];
  budgets: EdgeData["budgets"];
  challenges: EdgeData["challenges"];
  entries: EdgeData["entries"];
  prefs: EdgeData["prefs"];
  sidebarCompact: boolean;
}

export function parseStored(raw: unknown): EdgeData | null {
  const parsed = DataSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    tasks: parsed.data.tasks,
    txns: parsed.data.txns,
    budgets: parsed.data.budgets,
    challenges: parsed.data.challenges,
    entries: parsed.data.entries,
    prefs: mergePrefs(parsed.data.prefs as Partial<EdgeData["prefs"]> | undefined),
    sidebarCompact: parsed.data.sidebarCompact ?? false,
  };
}

export function parseBackup(raw: unknown): { data: BackupFile } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "This file is not an EDGE backup." };
  const record = raw as Record<string, unknown>;
  if (record.app !== "EDGE" || record.version !== 1) {
    return { error: "This file is not an EDGE backup from this version." };
  }
  const parsed = DataSchema.safeParse(record);
  if (!parsed.success) return { error: "This backup is missing records EDGE can trust. Nothing was changed." };
  return {
    data: {
      app: "EDGE",
      version: 1,
      exportedAt: typeof record.exportedAt === "string" ? record.exportedAt : new Date().toISOString(),
      tasks: parsed.data.tasks,
      txns: parsed.data.txns,
      budgets: parsed.data.budgets,
      challenges: parsed.data.challenges,
      entries: parsed.data.entries,
      prefs: mergePrefs(parsed.data.prefs as Partial<EdgeData["prefs"]> | undefined),
      sidebarCompact: parsed.data.sidebarCompact ?? false,
    },
  };
}

export function toBackup(data: EdgeData): BackupFile {
  return {
    app: "EDGE",
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks: data.tasks,
    txns: data.txns,
    budgets: data.budgets,
    challenges: data.challenges,
    entries: data.entries,
    prefs: data.prefs,
    sidebarCompact: data.sidebarCompact,
  };
}
