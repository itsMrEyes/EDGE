import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useToday } from "@/components/edge/shell";
import { Button, EmptyState, Meter, PageIntro, Panel, Segmented, controlClass } from "@/components/edge/ui";
import { downloadText, toCsv } from "@/lib/edge/csv";
import { formatDisplay, monthSeries, rangeFor } from "@/lib/edge/dates";
import { balance, budgetStatus, categoryTotals, sumAmount } from "@/lib/edge/logic";
import { formatMoney, moneyToMajor, parseMoney } from "@/lib/edge/money";
import { useEdge } from "@/lib/edge/store";

type Range = "month" | "year" | "all";

const CHART = {
  light: { grid: "#E5E7E1", text: "#5C6775", income: "#2F5D45", expense: "#9E3F2E" },
  dark: { grid: "#343E48", text: "#A5ADB5", income: "#91AA9A", expense: "#ED927F" },
};

export function FinancePage() {
  const today = useToday();
  const prefs = useEdge((state) => state.prefs);
  const txns = useEdge((state) => state.txns);
  const budgets = useEdge((state) => state.budgets);
  const setComposer = useEdge((state) => state.setComposer);
  const deleteTxn = useEdge((state) => state.deleteTxn);
  const addBudget = useEdge((state) => state.addBudget);
  const deleteBudget = useEdge((state) => state.deleteBudget);
  const [range, setRange] = useState<Range>("month");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "income" | "expense">("all");
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const [shown, setShown] = useState(40);
  const money = (amount: number) => formatMoney(amount, prefs);
  const bounds = range === "all" ? null : rangeFor(range, today, prefs.weekStartsOn);
  const from = bounds?.from;
  const to = bounds?.to;
  const income = sumAmount(txns, "income", from, to);
  const expense = sumAmount(txns, "expense", from, to);
  const colors = CHART[prefs.theme];
  const categories = categoryTotals(txns, "expense", from ?? "0000-01-01", to ?? "9999-12-31");
  const maxCategory = categories[0]?.amount ?? 0;
  const months = monthSeries(today, 6).map((month) => ({
    label: month.label,
    income: sumAmount(txns, "income", month.start, month.end),
    expense: sumAmount(txns, "expense", month.start, month.end),
  }));
  const budgetRows = budgetStatus(budgets, txns, today);
  const filtered = useMemo(
    () =>
      txns
        .filter((txn) => (from ? txn.date >= from : true) && (to ? txn.date <= to : true))
        .filter((txn) => (kind === "all" ? true : txn.kind === kind))
        .filter((txn) => `${txn.category} ${txn.note} ${txn.method} ${txn.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [txns, from, to, kind, query],
  );

  const exportCsv = () => {
    const rows = [
      ["date", "type", "amount", "currency", "category", "method", "note", "tags"],
      ...txns
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((txn) => [
          txn.date,
          txn.kind,
          moneyToMajor(txn.kind === "expense" ? -txn.amount : txn.amount, prefs.decimals),
          prefs.currencyCode,
          txn.category,
          txn.method,
          txn.note,
          txn.tags.join("|"),
        ]),
    ];
    downloadText(`edge-transactions-${today}.csv`, toCsv(rows), "text/csv;charset=utf-8");
    toast("Transactions exported");
  };

  return (
    <div>
      <PageIntro
        title="Finance"
        lede="Amounts are stored as whole minor units, so totals do not drift. The default currency is Iranian Toman."
        actions={
          <>
            <Button onClick={exportCsv} disabled={txns.length === 0}>Export CSV</Button>
            <Button onClick={() => setComposer({ kind: "txn", txnKind: "income" })}>Add income</Button>
            <Button variant="primary" onClick={() => setComposer({ kind: "txn", txnKind: "expense" })}>Add expense</Button>
          </>
        }
      />
      <div className="mt-6">
        <Segmented
          label="Finance range"
          value={range}
          onChange={(value) => {
            setRange(value);
            setShown(40);
          }}
          options={[
            { value: "month", label: "This month" },
            { value: "year", label: "This year" },
            { value: "all", label: "All time" },
          ]}
        />
      </div>
      {txns.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No money recorded" body="Add an income or expense. EDGE will not invent a balance." action={<Button variant="primary" onClick={() => setComposer({ kind: "txn", txnKind: "expense" })}>Add expense</Button>} />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <Panel><p className="text-sm text-secondary">Balance</p><p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{money(balance(txns))}</p></Panel>
          <Panel><p className="text-sm text-secondary">Income</p><p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-sage">{money(income)}</p></Panel>
          <Panel><p className="text-sm text-secondary">Expenses</p><p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{money(expense)}</p></Panel>
          <Panel><p className="text-sm text-secondary">Net</p><p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${income - expense < 0 ? "text-coral" : ""}`}>{money(income - expense)}</p></Panel>
        </div>
      )}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel>
          <h2 className="text-lg font-semibold tracking-tight">Monthly trend</h2>
          {txns.length === 0 ? <p className="mt-3 text-sm text-secondary">The chart appears after the first transaction.</p> : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={months}>
                  <CartesianGrid stroke={colors.grid} vertical={false} />
                  <XAxis dataKey="label" stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} width={48} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="income" fill={colors.income} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill={colors.expense} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
        <Panel>
          <h2 className="text-lg font-semibold tracking-tight">Expenses by category</h2>
          {categories.length === 0 ? <p className="mt-3 text-sm text-secondary">No expenses in this range.</p> : (
            <ul className="mt-4 space-y-3">
              {categories.map((item) => (
                <li key={item.category}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{item.category}</span>
                    <span className="tabular-nums">{money(item.amount)}</span>
                  </div>
                  <div className="mt-1"><Meter value={maxCategory === 0 ? 0 : (item.amount / maxCategory) * 100} label={`${item.category} share of the largest category`} /></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Budgets this month</h2>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = parseMoney(limit, prefs.decimals);
            if (parsed == null) {
              setBudgetError("Enter a limit greater than zero.");
              return;
            }
            const message = addBudget(category, parsed);
            if (message) {
              setBudgetError(message);
              return;
            }
            setBudgetError("");
            setCategory("");
            setLimit("");
            toast("Budget saved");
          }}
        >
          <input className={controlClass} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Category" aria-label="Budget category" />
          <input className={controlClass} value={limit} onChange={(event) => setLimit(event.target.value)} placeholder="Monthly limit" aria-label="Monthly limit" inputMode="decimal" />
          <Button variant="primary" type="submit">Add budget</Button>
        </form>
        {budgetError ? <p role="alert" className="mt-2 text-sm text-coral">{budgetError}</p> : null}
        {budgetRows.length === 0 ? <p className="mt-4 text-sm text-secondary">No category limits yet.</p> : (
          <ul className="mt-4 space-y-4">
            {budgetRows.map((budget) => (
              <li key={budget.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{budget.category}</span>
                  <span className={budget.remaining < 0 ? "text-coral tabular-nums" : "tabular-nums text-secondary"}>
                    {money(budget.spent)} of {money(budget.limit)} · {budget.remaining < 0 ? `${money(Math.abs(budget.remaining))} over` : `${money(budget.remaining)} left`}
                  </span>
                </div>
                <div className="mt-2"><Meter value={(budget.ratio ?? 0) * 100} label={`${budget.category} budget used`} /></div>
                <button type="button" className="mt-2 text-xs text-coral underline" onClick={() => { if (window.confirm(`Remove the ${budget.category} budget? Transactions stay.`)) deleteBudget(budget.id); }}>Remove budget</button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Transactions</h2>
          <div className="flex flex-wrap gap-2">
            <input className={`${controlClass} w-40`} value={query} onChange={(event) => { setQuery(event.target.value); setShown(40); }} placeholder="Search" aria-label="Search transactions" />
            <select className={controlClass} value={kind} aria-label="Transaction type" onChange={(event) => setKind(event.target.value as "all" | "income" | "expense")}>
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expenses</option>
            </select>
          </div>
        </div>
        {filtered.length === 0 ? <p className="mt-4 text-sm text-secondary">No transactions match.</p> : (
          <ul className="mt-4 divide-y divide-line">
            {filtered.slice(0, shown).map((txn) => (
              <li key={txn.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{txn.category}</p>
                  <p className="text-sm text-secondary">{formatDisplay(txn.date, prefs.dateFormat)} · {txn.method}{txn.note ? ` · ${txn.note}` : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`tabular-nums ${txn.kind === "income" ? "text-sage" : "text-ink"}`}>
                    {txn.kind === "income" ? "+" : "−"}
                    {money(txn.amount)}
                  </span>
                  <button type="button" className="text-xs underline" onClick={() => setComposer({ kind: "txn", id: txn.id })}>Edit</button>
                  <button type="button" className="text-xs text-coral underline" onClick={() => { if (window.confirm("Delete this transaction? This cannot be undone.")) deleteTxn(txn.id); }}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {filtered.length > shown ? <Button className="mt-4" onClick={() => setShown((count) => count + 40)}>Show more</Button> : null}
      </Panel>
    </div>
  );
}
