import { Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useState } from "react";
import { useToday } from "@/components/edge/shell";
import { TaskRow } from "@/components/edge/task-row";
import { Button, EmptyState, Meter, Panel } from "@/components/edge/ui";
import { formatShort, greeting, monthBounds, rangeFor } from "@/lib/edge/dates";
import {
  balance,
  budgetStatus,
  challengeProgress,
  completionSeries,
  completionStreak,
  consistency,
  plannedItems,
  rateSummary,
  relevantOccurrence,
  sumAmount,
} from "@/lib/edge/logic";
import { formatMoney, formatQuantity } from "@/lib/edge/money";
import { useEdge } from "@/lib/edge/store";
import type { WidgetId } from "@/lib/edge/types";

const CHART = {
  light: { grid: "#E5E7E1", text: "#5C6775", bar: "#202630" },
  dark: { grid: "#343E48", text: "#A5ADB5", bar: "#C5E878" },
};

export function OverviewPage() {
  const today = useToday();
  const prefs = useEdge((state) => state.prefs);
  const tasks = useEdge((state) => state.tasks);
  const txns = useEdge((state) => state.txns);
  const budgets = useEdge((state) => state.budgets);
  const challenges = useEdge((state) => state.challenges);
  const setComposer = useEdge((state) => state.setComposer);
  const moveWidget = useEdge((state) => state.moveWidget);
  const toggleWidget = useEdge((state) => state.toggleWidget);
  const [arranging, setArranging] = useState(false);
  const [hour] = useState(() => new Date().getHours());
  const name = prefs.name.trim();
  const month = monthBounds(today);
  const monthIncome = sumAmount(txns, "income", month.start, month.end);
  const monthExpense = sumAmount(txns, "expense", month.start, month.end);
  const dueToday = tasks.filter((task) => relevantOccurrence(task, today).state === "open").length;
  const overdue = tasks.filter((task) => relevantOccurrence(task, today).state === "overdue").length;
  const monthHasMoney = txns.some((txn) => txn.date >= month.start && txn.date <= month.end);
  const weeklyRange = rangeFor("7", today, prefs.weekStartsOn);
  const weeklyRate = rateSummary(plannedItems(tasks, weeklyRange.from, weeklyRange.to, today));
  const currentBalance = txns.length > 0 ? balance(txns) : null;
  const brief = [
    dueToday === 0 ? "Nothing is due today" : `${dueToday} due today`,
    overdue > 0 ? `${overdue} overdue` : null,
    monthHasMoney ? (monthIncome - monthExpense >= 0 ? "income is covering spending this month" : "spending is ahead of income this month") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const focus = tasks
    .map((task) => ({ task, occurrence: relevantOccurrence(task, today) }))
    .filter((item) => item.occurrence.state === "overdue" || item.occurrence.state === "open" || item.occurrence.state === "unscheduled")
    .sort((a, b) => {
      const rank = { overdue: 0, open: 1, unscheduled: 2, upcoming: 3, done: 4, archived: 5 };
      const priority = { high: 0, medium: 1, low: 2 };
      return (
        rank[a.occurrence.state] - rank[b.occurrence.state] ||
        priority[a.task.priority] - priority[b.task.priority] ||
        (a.occurrence.date ?? "9").localeCompare(b.occurrence.date ?? "9")
      );
    })
    .slice(0, 6);

  const visible = prefs.widgets.filter((widget) => widget.visible);
  const colors = CHART[prefs.theme];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">Your personal command center</p>
          <h1 className="text-3xl font-semibold tracking-tight leading-tight text-ink md:text-[2.8rem]">
            {greeting(hour)}{name ? `, ${name}` : ""}.
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary">{brief || "A clear view of your money, priorities, and momentum"}.</p>
        </div>
        <Button onClick={() => setArranging((value) => !value)}>{arranging ? "Done arranging" : "Customize view"}</Button>
      </div>
      <section aria-label="At a glance" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="edge-kpi p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-secondary">Total balance</span>
            <span className="flex size-8 items-center justify-center rounded-full bg-sunken text-sage"><Wallet className="size-4" /></span>
          </div>
          <p className="mt-3 text-[1.65rem] font-semibold tracking-tight tabular-nums">{currentBalance == null ? "—" : formatMoney(currentBalance, prefs)}</p>
          <p className="mt-1 text-xs text-secondary">{txns.length === 0 ? "Add transactions to establish your balance" : "Across recorded transactions"}</p>
        </div>
        <div className="edge-kpi p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-secondary">Income this month</span>
            <span className="flex size-8 items-center justify-center rounded-full bg-lime/35 text-ink"><ArrowUpRight className="size-4" /></span>
          </div>
          <p className="mt-3 text-[1.65rem] font-semibold tracking-tight tabular-nums">{formatMoney(monthIncome, prefs)}</p>
          <p className="mt-1 text-xs text-secondary">{monthHasMoney ? "Recorded this month" : "No income recorded this month"}</p>
        </div>
        <div className="edge-kpi p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-secondary">Expenses this month</span>
            <span className="flex size-8 items-center justify-center rounded-full bg-edge-coral/25 text-ink"><ArrowDownRight className="size-4" /></span>
          </div>
          <p className="mt-3 text-[1.65rem] font-semibold tracking-tight tabular-nums">{formatMoney(monthExpense, prefs)}</p>
          <p className="mt-1 text-xs text-secondary">{monthHasMoney ? "Recorded this month" : "No expenses recorded this month"}</p>
        </div>
        <div className="edge-kpi p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-secondary">Weekly completion</span>
            <span className="flex size-8 items-center justify-center rounded-full bg-sage/25 text-ink"><CheckCircle2 className="size-4" /></span>
          </div>
          <p className="mt-3 text-[1.65rem] font-semibold tracking-tight tabular-nums">{weeklyRate.rate == null ? "—" : `${Math.round(weeklyRate.rate * 100)}%`}</p>
          <p className="mt-1 text-xs text-secondary">{weeklyRate.rate == null ? "No planned items due yet" : `${weeklyRate.completed} of ${weeklyRate.due} due items completed`}</p>
        </div>
      </section>
      {visible.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="Every panel is hidden" body="Turn a panel back on to see what needs you today." action={<Button onClick={() => setArranging(true)}>Arrange panels</Button>} />
        </div>
      ) : null}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {prefs.widgets.map((widget) =>
          widget.visible ? (
            <div key={widget.id} className={widget.id === "challenges" ? "lg:col-span-12" : widget.id === "next" || widget.id === "week" ? "lg:col-span-7" : "lg:col-span-5"}>
              {arranging ? (
                <div className="mb-2 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => moveWidget(widget.id, -1)}>Move up</Button>
                  <Button size="sm" onClick={() => moveWidget(widget.id, 1)}>Move down</Button>
                  <Button size="sm" onClick={() => toggleWidget(widget.id)}>Hide</Button>
                </div>
              ) : null}
              <Widget
                id={widget.id}
                today={today}
                focus={focus}
                colors={colors}
                onAddTask={() => setComposer({ kind: "task" })}
                onAddTxn={() => setComposer({ kind: "txn", txnKind: "expense" })}
              />
            </div>
          ) : arranging ? (
            <div key={widget.id} className="lg:col-span-12">
              <button type="button" className="text-sm underline" onClick={() => toggleWidget(widget.id)}>
                Show {widget.id}
              </button>
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}

function Widget({
  id,
  today,
  focus,
  colors,
  onAddTask,
  onAddTxn,
}: {
  id: WidgetId;
  today: string;
  focus: { task: ReturnType<typeof useEdge.getState>["tasks"][number]; occurrence: { state: string } }[];
  colors: { grid: string; text: string; bar: string };
  onAddTask: () => void;
  onAddTxn: () => void;
}) {
  const prefs = useEdge((state) => state.prefs);
  const tasks = useEdge((state) => state.tasks);
  const txns = useEdge((state) => state.txns);
  const budgets = useEdge((state) => state.budgets);
  const challenges = useEdge((state) => state.challenges);
  const money = (amount: number) => formatMoney(amount, prefs);

  if (id === "next") {
    return (
      <Panel>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Next</h2>
          <Link to="/tasks" className="text-sm underline">All tasks</Link>
        </div>
        {focus.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Nothing queued" body="Add a task when something needs a day or a decision." action={<Button variant="primary" onClick={onAddTask}>Add a task</Button>} />
          </div>
        ) : (
          <div className="mt-2">
            {focus.map((item) => (
              <TaskRow key={item.task.id} task={item.task} today={today} dateFormat={prefs.dateFormat} />
            ))}
          </div>
        )}
      </Panel>
    );
  }

  if (id === "money") {
    const month = monthBounds(today);
    const income = sumAmount(txns, "income", month.start, month.end);
    const expense = sumAmount(txns, "expense", month.start, month.end);
    const budgetsNow = budgetStatus(budgets, txns, today);
    const tight = budgetsNow.find((item) => item.ratio != null && item.ratio >= 0.8) ?? null;
    return (
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Money</h2>
        {txns.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No transactions yet" body="Add income or an expense to see a balance you can trust." action={<Button variant="primary" onClick={onAddTxn}>Add an expense</Button>} />
          </div>
        ) : (
          <>
            <p className="mt-4 text-sm text-secondary">Balance</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{money(balance(txns))}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-secondary">Income this month</dt><dd className="tabular-nums text-sage">{money(income)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-secondary">Expenses this month</dt><dd className="tabular-nums">{money(expense)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-secondary">Net this month</dt><dd className="tabular-nums">{money(income - expense)}</dd></div>
            </dl>
            {tight ? (
              <div className="mt-4">
                <p className="text-sm">{tight.category} · {money(tight.spent)} of {money(tight.limit)}</p>
                <div className="mt-2"><Meter value={(tight.ratio ?? 0) * 100} label={`${tight.category} budget`} /></div>
              </div>
            ) : null}
          </>
        )}
      </Panel>
    );
  }

  if (id === "week") {
    const range = rangeFor("week", today, prefs.weekStartsOn);
    const series = completionSeries(tasks, range.from, range.to).map((item) => ({ ...item, label: formatShort(item.date) }));
    const total = series.reduce((sum, item) => sum + item.count, 0);
    return (
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">This week</h2>
        <p className="mt-1 text-sm text-secondary">Completions by the day you checked them off. {total === 0 ? "None yet." : `${total} this week.`}</p>
        <div className="mt-4 h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series}>
              <CartesianGrid stroke={colors.grid} vertical={false} />
              <XAxis dataKey="label" stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} width={24} />
              <Tooltip cursor={{ fill: "transparent" }} />
              <Bar dataKey="count" fill={colors.bar} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    );
  }

  if (id === "pulse") {
    const range = rangeFor("7", today, prefs.weekStartsOn);
    const rate = rateSummary(plannedItems(tasks, range.from, range.to, today));
    const steady = consistency(tasks, range.from, range.to, today);
    const streak = completionStreak(tasks, today);
    return (
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Consistency</h2>
        <p className="mt-4 text-sm text-secondary">Completion rate, last 7 days</p>
        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{rate.rate == null ? "—" : `${Math.round(rate.rate * 100)}%`}</p>
        <p className="mt-1 text-sm text-secondary">
          {rate.rate == null ? "Nothing was due." : `${rate.completed} of ${rate.due} due items completed. Future items are excluded.`}
        </p>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-secondary">Days with a completion</dt>
            <dd className="tabular-nums">{steady.elapsed === 0 || steady.rate == null ? "—" : `${steady.activeDays} of ${steady.elapsed}`}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-secondary">Streak</dt>
            <dd className="tabular-nums">{streak.days === 0 ? "None" : `${streak.days} day${streak.days === 1 ? "" : "s"}`}</dd>
          </div>
        </dl>
      </Panel>
    );
  }

  const active = challenges.filter((challenge) => challenge.status === "active");
  return (
    <Panel>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Challenges</h2>
        <Link to="/challenges" className="text-sm underline">Open</Link>
      </div>
      {active.length === 0 ? (
        <p className="mt-3 text-sm text-secondary">No active challenge. Add one when you want a target with an end date.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {active.slice(0, 3).map((challenge) => {
            const progress = challengeProgress(challenge, today);
            return (
              <li key={challenge.id}>
                <div className="flex justify-between gap-3 text-sm">
                  <span>{challenge.title}</span>
                  <span className="tabular-nums text-secondary">
                    {progress.label === "daily"
                      ? `${progress.current} of ${progress.target} days`
                      : `${formatQuantity(progress.current)} / ${formatQuantity(progress.target)} ${challenge.unit}`}
                  </span>
                </div>
                <div className="mt-2">
                  <Meter value={(progress.ratio ?? 0) * 100} label={`${challenge.title} progress`} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
