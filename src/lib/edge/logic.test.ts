import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseBackup } from "./backup.ts";
import { formatMoney, parseMoney } from "./money.ts";
import { budgetStatus, challengeProgress, completionStreak, occurrenceDates, plannedItems, rateSummary, relevantOccurrence } from "./logic.ts";
import type { Challenge, Task, Transaction } from "./types.ts";

function task(partial: Partial<Task> & Pick<Task, "id" | "title">): Task {
  return {
    description: "",
    priority: "medium",
    status: "open",
    due: null,
    start: null,
    category: "Personal",
    tags: [],
    recurrence: null,
    completions: [],
    skips: [],
    completedAt: null,
    completedOn: null,
    archivedOn: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    origin: "user",
    ...partial,
  };
}

describe("money", () => {
  it("parses grouped toman amounts as integers", () => {
    assert.equal(parseMoney("48,000,000", 0), 48_000_000);
    assert.equal(parseMoney("۴۸۰", 0), 480);
    assert.equal(parseMoney("10.50", 2), 1050);
    assert.equal(parseMoney("10.5", 2), 1050);
    assert.equal(parseMoney("10.555", 2), null);
    assert.equal(parseMoney("0", 0), null);
    assert.equal(parseMoney("-5", 0), null);
  });

  it("formats without floating point", () => {
    const text = formatMoney(10_050, { currencySymbol: "$", currencyPosition: "prefix", decimals: 2, grouping: true });
    assert.equal(text, "$100.50");
    assert.equal(
      formatMoney(48_000_000, { currencySymbol: "تومان", currencyPosition: "suffix", decimals: 0, grouping: true }),
      "48,000,000 تومان",
    );
  });
});

describe("recurrence", () => {
  it("steps weekly dates without duplicates", () => {
    const dates = occurrenceDates({ freq: "weekly", interval: 1, anchor: "2026-01-05" }, "2026-01-01", "2026-01-31");
    assert.deepEqual(dates, ["2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26"]);
  });

  it("keeps the oldest incomplete occurrence in front", () => {
    const item = task({
      id: "walk",
      title: "Walk",
      recurrence: { freq: "daily", interval: 1, anchor: "2026-04-01" },
      completions: ["2026-04-01"],
      skips: [],
    });
    assert.deepEqual(relevantOccurrence(item, "2026-04-04"), { date: "2026-04-02", state: "overdue" });
  });
});

describe("performance", () => {
  it("excludes future items from the completion rate", () => {
    const tasks = [
      task({ id: "a", title: "A", due: "2026-04-01", status: "done", completedOn: "2026-04-01" }),
      task({ id: "b", title: "B", due: "2026-04-02" }),
      task({ id: "c", title: "C", due: "2026-04-10" }),
    ];
    const items = plannedItems(tasks, "2026-04-01", "2026-04-30", "2026-04-03");
    const rate = rateSummary(items);
    assert.equal(rate.upcoming, 1);
    assert.equal(rate.completed, 1);
    assert.equal(rate.missed, 1);
    assert.equal(rate.due, 2);
    assert.equal(rate.rate, 0.5);
  });

  it("breaks a streak on a day with no completion", () => {
    const tasks = [
      task({ id: "a", title: "A", status: "done", completedOn: "2026-04-03" }),
      task({ id: "b", title: "B", status: "done", completedOn: "2026-04-02" }),
      task({ id: "c", title: "C", status: "done", completedOn: "2026-03-30" }),
    ];
    assert.deepEqual(completionStreak(tasks, "2026-04-03"), { days: 2, ending: "2026-04-03" });
  });
});

describe("finance and challenges", () => {
  it("computes remaining budget from integer minor units", () => {
    const txns: Transaction[] = [
      {
        id: "1",
        kind: "expense",
        amount: 9_200_000,
        date: "2026-04-04",
        category: "Food",
        note: "",
        method: "Card",
        tags: [],
        createdAt: "",
        updatedAt: "",
        origin: "user",
      },
    ];
    const [food] = budgetStatus([{ id: "b", category: "Food", limit: 8_000_000 }], txns, "2026-04-10");
    assert.equal(food?.spent, 9_200_000);
    assert.equal(food?.remaining, -1_200_000);
  });

  it("sums challenge logs exactly", () => {
    const challenge: Challenge = {
      id: "c",
      title: "Read",
      description: "",
      start: "2026-01-01",
      end: "2026-12-31",
      measure: "total",
      target: 1200,
      unit: "books",
      status: "active",
      logs: [
        { date: "2026-01-02", value: 100, note: "" },
        { date: "2026-02-02", value: 100, note: "" },
      ],
      createdAt: "",
      updatedAt: "",
      origin: "user",
    };
    const progress = challengeProgress(challenge, "2026-04-01");
    assert.equal(progress.current, 200);
    assert.equal(progress.ratio, 200 / 1200);
  });
});

describe("backup", () => {
  it("rejects a file that is not an EDGE backup", () => {
    const result = parseBackup({ hello: true });
    assert.equal("error" in result, true);
  });
});
