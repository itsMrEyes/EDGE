import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { parseStored, toBackup, type BackupFile } from "@/lib/edge/backup";
import { todayISO } from "@/lib/edge/dates";
import { missedDates, relevantOccurrence } from "@/lib/edge/logic";
import { defaultPrefs, mergePrefs } from "@/lib/edge/prefs";
import { buildSample } from "@/lib/edge/sample";
import type {
  Budget,
  Challenge,
  ChallengeLog,
  Composer,
  EdgeData,
  JournalEntry,
  Prefs,
  Priority,
  Recurrence,
  Task,
  Transaction,
  WidgetId,
} from "@/lib/edge/types";

const STORAGE_KEY = "edge-os-v1";

export interface TaskDraft {
  title: string;
  description: string;
  priority: Priority;
  due: string | null;
  start: string | null;
  category: string;
  tags: string[];
  recurrence: Recurrence | null;
}

export interface TxnDraft {
  kind: "income" | "expense";
  amount: number;
  date: string;
  category: string;
  note: string;
  method: string;
  tags: string[];
}

export interface ChallengeDraft {
  title: string;
  description: string;
  start: string;
  end: string;
  measure: "total" | "daily";
  target: number;
  unit: string;
}

export interface EntryDraft {
  date: string;
  title: string;
  body: string;
  tags: string[];
  category: string;
}

interface EdgeState extends EdgeData {
  hydrated: boolean;
  recovery: boolean;
  composer: Composer;
  begin: (name: string) => void;
  loadSample: (today: string, name: string) => void;
  removeSample: () => void;
  setComposer: (composer: Composer) => void;
  toggleSidebar: () => void;
  updatePrefs: (patch: Partial<Prefs>) => void;
  moveWidget: (id: WidgetId, direction: -1 | 1) => void;
  toggleWidget: (id: WidgetId) => void;
  addTask: (draft: TaskDraft) => void;
  updateTask: (id: string, draft: TaskDraft) => void;
  deleteTask: (id: string) => void;
  archiveTask: (id: string, today: string) => void;
  restoreTask: (id: string) => void;
  completeRelevant: (id: string, today: string) => { id: string; date: string } | null;
  revertComplete: (id: string, date: string) => void;
  skipEarlier: (id: string, today: string) => void;
  addTxn: (draft: TxnDraft) => void;
  updateTxn: (id: string, draft: TxnDraft) => void;
  deleteTxn: (id: string) => void;
  addBudget: (category: string, limit: number) => string | null;
  updateBudget: (id: string, limit: number) => void;
  deleteBudget: (id: string) => void;
  addChallenge: (draft: ChallengeDraft) => void;
  updateChallenge: (id: string, draft: ChallengeDraft) => void;
  deleteChallenge: (id: string) => void;
  setChallengeStatus: (id: string, status: Challenge["status"]) => void;
  logChallenge: (id: string, log: ChallengeLog) => void;
  deleteChallengeLog: (id: string, date: string) => void;
  addEntry: (draft: EntryDraft) => void;
  updateEntry: (id: string, draft: EntryDraft) => void;
  deleteEntry: (id: string) => void;
  restoreBackup: (file: BackupFile) => void;
  clearRecords: () => void;
  exportData: () => BackupFile;
}

function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function nowStamp(): { at: string; day: string } {
  const now = new Date();
  return { at: now.toISOString(), day: todayISO(now) };
}

function blankData(): EdgeData {
  return {
    tasks: [],
    txns: [],
    budgets: [],
    challenges: [],
    entries: [],
    prefs: defaultPrefs(),
    sidebarCompact: false,
  };
}

export const useEdge = create<EdgeState>()(
  persist(
    (set, get) => ({
      ...blankData(),
      hydrated: false,
      recovery: false,
      composer: null,
      begin: (name) =>
        set((state) => ({
          prefs: { ...state.prefs, welcomed: true, name: name.trim().slice(0, 40) },
        })),
      loadSample: (today, name) => {
        const sample = buildSample(today);
        set((state) => ({
          tasks: [...state.tasks.filter((task) => task.origin !== "sample"), ...sample.tasks],
          txns: [...state.txns.filter((txn) => txn.origin !== "sample"), ...sample.txns],
          budgets: [
            ...state.budgets.filter((budget) => budget.origin !== "sample"),
            ...sample.budgets.filter(
              (budget) =>
                !state.budgets.some(
                  (existing) =>
                    existing.origin !== "sample" && existing.category.toLowerCase() === budget.category.toLowerCase(),
                ),
            ),
          ],
          challenges: [...state.challenges.filter((challenge) => challenge.origin !== "sample"), ...sample.challenges],
          entries: [...state.entries.filter((entry) => entry.origin !== "sample"), ...sample.entries],
          prefs: {
            ...state.prefs,
            welcomed: true,
            name: name.trim() ? name.trim().slice(0, 40) : state.prefs.name,
          },
        }));
      },
      removeSample: () =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.origin !== "sample"),
          txns: state.txns.filter((txn) => txn.origin !== "sample"),
          budgets: state.budgets.filter((budget) => budget.origin !== "sample"),
          challenges: state.challenges.filter((challenge) => challenge.origin !== "sample"),
          entries: state.entries.filter((entry) => entry.origin !== "sample"),
        })),
      setComposer: (composer) => set({ composer }),
      toggleSidebar: () => set((state) => ({ sidebarCompact: !state.sidebarCompact })),
      updatePrefs: (patch) => set((state) => ({ prefs: mergePrefs({ ...state.prefs, ...patch }) })),
      moveWidget: (id, direction) =>
        set((state) => {
          const widgets = [...state.prefs.widgets];
          const index = widgets.findIndex((widget) => widget.id === id);
          const next = index + direction;
          if (index < 0 || next < 0 || next >= widgets.length) return state;
          const [item] = widgets.splice(index, 1);
          if (!item) return state;
          widgets.splice(next, 0, item);
          return { prefs: { ...state.prefs, widgets } };
        }),
      toggleWidget: (id) =>
        set((state) => ({
          prefs: {
            ...state.prefs,
            widgets: state.prefs.widgets.map((widget) =>
              widget.id === id ? { ...widget, visible: !widget.visible } : widget,
            ),
          },
        })),
      addTask: (draft) => {
        const { at } = nowStamp();
        const task: Task = {
          id: uid(),
          title: draft.title.trim(),
          description: draft.description.trim(),
          priority: draft.priority,
          status: "open",
          due: draft.recurrence ? draft.recurrence.anchor : draft.due,
          start: draft.start,
          category: draft.category.trim() || "Personal",
          tags: draft.tags,
          recurrence: draft.recurrence,
          completions: [],
          skips: [],
          completedAt: null,
          completedOn: null,
          archivedOn: null,
          createdAt: at,
          updatedAt: at,
          origin: "user",
        };
        set((state) => ({ tasks: [task, ...state.tasks] }));
      },
      updateTask: (id, draft) => {
        const { at } = nowStamp();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  title: draft.title.trim(),
                  description: draft.description.trim(),
                  priority: draft.priority,
                  due: draft.recurrence ? draft.recurrence.anchor : draft.due,
                  start: draft.start,
                  category: draft.category.trim() || "Personal",
                  tags: draft.tags,
                  recurrence: draft.recurrence,
                  updatedAt: at,
                }
              : task,
          ),
        }));
      },
      deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) })),
      archiveTask: (id, today) => {
        const { at } = nowStamp();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, status: "archived", archivedOn: task.archivedOn ?? today, updatedAt: at } : task,
          ),
        }));
      },
      restoreTask: (id) => {
        const { at } = nowStamp();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const status = task.recurrence ? "open" : task.completedOn ? "done" : "open";
            return { ...task, status, archivedOn: null, updatedAt: at };
          }),
        }));
      },
      completeRelevant: (id, today) => {
        let undo: { id: string; date: string } | null = null;
        const { at, day } = nowStamp();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id || task.status === "archived") return task;
            if (task.recurrence) {
              const occurrence = relevantOccurrence(task, today);
              if (!occurrence.date || occurrence.state === "upcoming" || occurrence.state === "done") return task;
              if (task.completions.includes(occurrence.date)) return task;
              undo = { id, date: occurrence.date };
              return {
                ...task,
                completions: [...task.completions, occurrence.date].sort(),
                skips: task.skips.filter((date) => date !== occurrence.date),
                updatedAt: at,
              };
            }
            if (task.status !== "open") return task;
            undo = { id, date: day };
            return { ...task, status: "done", completedAt: at, completedOn: day, updatedAt: at };
          }),
        }));
        return undo;
      },
      revertComplete: (id, date) => {
        const { at } = nowStamp();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            if (task.recurrence) {
              return { ...task, completions: task.completions.filter((item) => item !== date), updatedAt: at };
            }
            return { ...task, status: "open", completedAt: null, completedOn: null, updatedAt: at };
          }),
        }));
      },
      skipEarlier: (id, today) => {
        const { at } = nowStamp();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const missed = missedDates(task, today);
            if (missed.length === 0) return task;
            return { ...task, skips: [...new Set([...task.skips, ...missed])].sort(), updatedAt: at };
          }),
        }));
      },
      addTxn: (draft) => {
        const { at } = nowStamp();
        const txn: Transaction = { id: uid(), ...draft, note: draft.note.trim(), createdAt: at, updatedAt: at, origin: "user" };
        set((state) => ({ txns: [txn, ...state.txns] }));
      },
      updateTxn: (id, draft) => {
        const { at } = nowStamp();
        set((state) => ({
          txns: state.txns.map((txn) => (txn.id === id ? { ...txn, ...draft, note: draft.note.trim(), updatedAt: at } : txn)),
        }));
      },
      deleteTxn: (id) => set((state) => ({ txns: state.txns.filter((txn) => txn.id !== id) })),
      addBudget: (category, limit) => {
        const name = category.trim();
        if (!name || limit <= 0) return "Enter a category and a limit greater than zero.";
        if (get().budgets.some((budget) => budget.category.toLowerCase() === name.toLowerCase())) {
          return "That category already has a budget. Edit the existing one.";
        }
        const budget: Budget = { id: uid(), category: name, limit, origin: "user" };
        set((state) => ({ budgets: [...state.budgets, budget] }));
        return null;
      },
      updateBudget: (id, limit) =>
        set((state) => ({
          budgets: state.budgets.map((budget) => (budget.id === id ? { ...budget, limit } : budget)),
        })),
      deleteBudget: (id) => set((state) => ({ budgets: state.budgets.filter((budget) => budget.id !== id) })),
      addChallenge: (draft) => {
        const { at } = nowStamp();
        const challenge: Challenge = {
          id: uid(),
          ...draft,
          title: draft.title.trim(),
          description: draft.description.trim(),
          unit: draft.unit.trim(),
          status: "active",
          logs: [],
          createdAt: at,
          updatedAt: at,
          origin: "user",
        };
        set((state) => ({ challenges: [challenge, ...state.challenges] }));
      },
      updateChallenge: (id, draft) => {
        const { at } = nowStamp();
        set((state) => ({
          challenges: state.challenges.map((challenge) =>
            challenge.id === id
              ? {
                  ...challenge,
                  ...draft,
                  title: draft.title.trim(),
                  description: draft.description.trim(),
                  unit: draft.unit.trim(),
                  updatedAt: at,
                }
              : challenge,
          ),
        }));
      },
      deleteChallenge: (id) =>
        set((state) => ({ challenges: state.challenges.filter((challenge) => challenge.id !== id) })),
      setChallengeStatus: (id, status) => {
        const { at } = nowStamp();
        set((state) => ({
          challenges: state.challenges.map((challenge) =>
            challenge.id === id ? { ...challenge, status, updatedAt: at } : challenge,
          ),
        }));
      },
      logChallenge: (id, log) => {
        const { at } = nowStamp();
        set((state) => ({
          challenges: state.challenges.map((challenge) => {
            if (challenge.id !== id) return challenge;
            const logs = challenge.logs.filter((item) => item.date !== log.date);
            logs.push(log);
            logs.sort((a, b) => b.date.localeCompare(a.date));
            return { ...challenge, logs, updatedAt: at };
          }),
        }));
      },
      deleteChallengeLog: (id, date) => {
        const { at } = nowStamp();
        set((state) => ({
          challenges: state.challenges.map((challenge) =>
            challenge.id === id
              ? { ...challenge, logs: challenge.logs.filter((log) => log.date !== date), updatedAt: at }
              : challenge,
          ),
        }));
      },
      addEntry: (draft) => {
        const { at } = nowStamp();
        const entry: JournalEntry = {
          id: uid(),
          ...draft,
          title: draft.title.trim(),
          body: draft.body.trim(),
          category: draft.category.trim() || "Journal",
          createdAt: at,
          updatedAt: at,
          origin: "user",
        };
        set((state) => ({ entries: [entry, ...state.entries] }));
      },
      updateEntry: (id, draft) => {
        const { at } = nowStamp();
        set((state) => ({
          entries: state.entries.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  ...draft,
                  title: draft.title.trim(),
                  body: draft.body.trim(),
                  category: draft.category.trim() || "Journal",
                  updatedAt: at,
                }
              : entry,
          ),
        }));
      },
      deleteEntry: (id) => set((state) => ({ entries: state.entries.filter((entry) => entry.id !== id) })),
      restoreBackup: (file) =>
        set({
          tasks: file.tasks,
          txns: file.txns,
          budgets: file.budgets,
          challenges: file.challenges,
          entries: file.entries,
          prefs: { ...file.prefs, welcomed: true },
          sidebarCompact: file.sidebarCompact,
          composer: null,
        }),
      clearRecords: () =>
        set((state) => ({
          tasks: [],
          txns: [],
          budgets: [],
          challenges: [],
          entries: [],
          prefs: state.prefs,
        })),
      exportData: () => {
        const state = get();
        return toBackup({
          tasks: state.tasks,
          txns: state.txns,
          budgets: state.budgets,
          challenges: state.challenges,
          entries: state.entries,
          prefs: state.prefs,
          sidebarCompact: state.sidebarCompact,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        tasks: state.tasks,
        txns: state.txns,
        budgets: state.budgets,
        challenges: state.challenges,
        entries: state.entries,
        prefs: state.prefs,
        sidebarCompact: state.sidebarCompact,
      }),
      version: 1,
    },
  ),
);

let hydratePromise: Promise<void> | null = null;

export function hydrateEdge(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (!hydratePromise) {
    hydratePromise = (async () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          let parsed: unknown;
          try {
            parsed = JSON.parse(raw);
          } catch {
            localStorage.setItem("edge-os-v1-unreadable", raw);
            localStorage.removeItem(STORAGE_KEY);
            useEdge.setState({ hydrated: true, recovery: true });
            return;
          }
          const envelope = parsed as { state?: unknown };
          const stored = parseStored(envelope.state ?? parsed);
          if (!stored) {
            localStorage.setItem("edge-os-v1-unreadable", raw);
            localStorage.removeItem(STORAGE_KEY);
            useEdge.setState({ hydrated: true, recovery: true });
            return;
          }
        }
        await useEdge.persist.rehydrate();
        useEdge.setState((state) => ({ hydrated: true, prefs: mergePrefs(state.prefs), recovery: false }));
      } catch {
        useEdge.setState({ hydrated: true });
      }
    })();
  }
  return hydratePromise;
}

export function useHydrateEdge(): boolean {
  const hydrated = useEdge((state) => state.hydrated);
  useEffect(() => {
    void hydrateEdge();
  }, []);
  return hydrated;
}
