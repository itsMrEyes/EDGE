import { useState } from "react";
import { toast } from "sonner";
import { useToday } from "@/components/edge/shell";
import { Button, PageIntro, Panel, Segmented, controlClass } from "@/components/edge/ui";
import { downloadText, toCsv } from "@/lib/edge/csv";
import { formatDisplay, isDay, rangeFor } from "@/lib/edge/dates";
import { balance, budgetStatus, challengeProgress, plannedItems, rateSummary, sumAmount } from "@/lib/edge/logic";
import { formatMoney, formatQuantity, moneyToMajor } from "@/lib/edge/money";
import { useEdge } from "@/lib/edge/store";

type Preset = "day" | "week" | "month" | "custom";

export function ReportsPage() {
  const today = useToday();
  const prefs = useEdge((state) => state.prefs);
  const tasks = useEdge((state) => state.tasks);
  const txns = useEdge((state) => state.txns);
  const budgets = useEdge((state) => state.budgets);
  const challenges = useEdge((state) => state.challenges);
  const entries = useEdge((state) => state.entries);
  const [preset, setPreset] = useState<Preset>("week");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const bounds = preset === "custom" ? { from, to } : rangeFor(preset, today, prefs.weekStartsOn);
  const valid = isDay(bounds.from) && isDay(bounds.to) && bounds.to >= bounds.from;
  const items = valid ? plannedItems(tasks, bounds.from, bounds.to, today) : [];
  const rate = rateSummary(items);
  const income = valid ? sumAmount(txns, "income", bounds.from, bounds.to) : 0;
  const expense = valid ? sumAmount(txns, "expense", bounds.from, bounds.to) : 0;
  const txInRange = valid ? txns.filter((txn) => txn.date >= bounds.from && txn.date <= bounds.to) : [];
  const notes = valid ? entries.filter((entry) => entry.date >= bounds.from && entry.date <= bounds.to) : [];
  const money = (amount: number) => formatMoney(amount, prefs);
  const completed = items.filter((item) => item.outcome === "completed");
  const missed = items.filter((item) => item.outcome === "missed" || item.outcome === "skipped");

  const exportTasks = () => {
    const rows = [["date", "title", "outcome", "late"], ...items.map((item) => [item.date, item.title, item.outcome, item.late ? "yes" : "no"])];
    downloadText(`edge-tasks-${bounds.from}.csv`, toCsv(rows), "text/csv;charset=utf-8");
    toast("Task report exported");
  };
  const exportMoney = () => {
    const rows = [["date", "type", "amount", "currency", "category", "note"], ...txInRange.map((txn) => [txn.date, txn.kind, moneyToMajor(txn.kind === "expense" ? -txn.amount : txn.amount, prefs.decimals), prefs.currencyCode, txn.category, txn.note])];
    downloadText(`edge-money-${bounds.from}.csv`, toCsv(rows), "text/csv;charset=utf-8");
    toast("Money report exported");
  };

  return (
    <div>
      <PageIntro
        title="Reports"
        lede="Every figure on this page is counted from records you saved. Empty sections stay empty."
        actions={
          <>
            <Button onClick={exportTasks} disabled={!valid || items.length === 0}>Tasks CSV</Button>
            <Button onClick={exportMoney} disabled={txInRange.length === 0}>Money CSV</Button>
            <Button variant="primary" onClick={() => window.print()}>Print or save PDF</Button>
          </>
        }
      />
      <div className="mt-6 flex flex-col gap-3">
        <Segmented
          label="Report range"
          value={preset}
          onChange={setPreset}
          options={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
            { value: "custom", label: "Custom" },
          ]}
        />
        {preset === "custom" ? (
          <div className="flex flex-wrap gap-2">
            <input className={controlClass} type="date" value={from} aria-label="From" onChange={(event) => setFrom(event.target.value)} />
            <input className={controlClass} type="date" value={to} aria-label="To" onChange={(event) => setTo(event.target.value)} />
          </div>
        ) : (
          <p className="text-sm text-secondary">{formatDisplay(bounds.from, prefs.dateFormat)} – {formatDisplay(bounds.to, prefs.dateFormat)}</p>
        )}
      </div>
      {!valid ? <p className="mt-4 text-sm text-coral">Choose a start date that is on or before the end date.</p> : null}
      <div className="mt-6 hidden print:block">
        <p className="text-sm">EDGE report · {bounds.from} to {bounds.to}</p>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Panel>
          <p className="text-sm text-secondary">Tasks completed</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{rate.completed}</p>
          <p className="mt-2 text-sm text-secondary">{rate.due === 0 ? "No planned items were due." : `${rate.completed} of ${rate.due} due items.`}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-secondary">Net cash flow</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{txInRange.length === 0 ? "—" : money(income - expense)}</p>
          <p className="mt-2 text-sm text-secondary">{txInRange.length === 0 ? "No transactions in this range." : `Income ${money(income)} · expenses ${money(expense)}`}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-secondary">Journal entries</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{notes.length}</p>
          <p className="mt-2 text-sm text-secondary">All-time balance {txns.length === 0 ? "—" : money(balance(txns))}.</p>
        </Panel>
      </div>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Completed</h2>
        {completed.length === 0 ? <p className="mt-2 text-sm text-secondary">No completed planned items in this range.</p> : (
          <ul className="mt-3 space-y-1 text-sm">{completed.slice(0, 40).map((item) => <li key={`${item.taskId}-${item.date}`}>{item.title} · {formatDisplay(item.date, prefs.dateFormat)}{item.late ? " · late" : ""}</li>)}</ul>
        )}
      </Panel>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Missed</h2>
        {missed.length === 0 ? <p className="mt-2 text-sm text-secondary">No missed items in this range.</p> : (
          <ul className="mt-3 space-y-1 text-sm">{missed.slice(0, 40).map((item) => <li key={`${item.taskId}-${item.date}-m`}>{item.title} · {formatDisplay(item.date, prefs.dateFormat)} · {item.outcome}</li>)}</ul>
        )}
      </Panel>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Budgets</h2>
        {budgets.length === 0 ? <p className="mt-2 text-sm text-secondary">No budgets saved.</p> : (
          <ul className="mt-3 space-y-1 text-sm">
            {budgetStatus(budgets, txns, today).map((budget) => (
              <li key={budget.id}>{budget.category}: {money(budget.spent)} of {money(budget.limit)} this month{budget.remaining < 0 ? " · over" : ""}</li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-secondary">Budget lines always describe the current month, even if the report range is different.</p>
      </Panel>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Challenges</h2>
        {challenges.length === 0 ? <p className="mt-2 text-sm text-secondary">No challenges saved.</p> : (
          <ul className="mt-3 space-y-2 text-sm">
            {challenges.map((challenge) => {
              const progress = challengeProgress(challenge, today);
              return (
                <li key={challenge.id}>
                  {challenge.title} · {challenge.status} · {progress.label === "daily" ? `${progress.current} of ${progress.target} days` : `${formatQuantity(progress.current)} / ${formatQuantity(progress.target)} ${challenge.unit}`}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
