import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useToday } from "@/components/edge/shell";
import { PageIntro, Panel, Segmented } from "@/components/edge/ui";
import { formatDisplay, formatShort, rangeFor } from "@/lib/edge/dates";
import { completionSeries, completionStreak, consistency, plannedItems, rateSummary } from "@/lib/edge/logic";
import { useEdge } from "@/lib/edge/store";

type Span = "7" | "30" | "month";

export function PerformancePage() {
  const today = useToday();
  const tasks = useEdge((state) => state.tasks);
  const prefs = useEdge((state) => state.prefs);
  const [span, setSpan] = useState<Span>("7");
  const range = rangeFor(span, today, prefs.weekStartsOn);
  const items = plannedItems(tasks, range.from, range.to, today);
  const rate = rateSummary(items);
  const steady = consistency(tasks, range.from, range.to, today);
  const streak = completionStreak(tasks, today);
  const series = completionSeries(tasks, range.from, range.to).map((item) => ({ ...item, label: formatShort(item.date) }));
  const missed = items.filter((item) => item.outcome === "missed" || item.outcome === "skipped");
  const colors = prefs.theme === "dark" ? { grid: "#343E48", text: "#A5ADB5", bar: "#C5E878" } : { grid: "#E5E7E1", text: "#5C6775", bar: "#202630" };

  return (
    <div>
      <PageIntro
        title="Performance"
        lede="These numbers only count planned work. A blank result means nothing was due, not that you failed."
      />
      <div className="mt-6">
        <Segmented
          label="Performance range"
          value={span}
          onChange={setSpan}
          options={[
            { value: "7", label: "7 days" },
            { value: "30", label: "30 days" },
            { value: "month", label: "This month" },
          ]}
        />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Panel>
          <p className="text-sm text-secondary">Completion rate</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{rate.rate == null ? "—" : `${Math.round(rate.rate * 100)}%`}</p>
          <p className="mt-2 text-sm text-secondary">{rate.rate == null ? "Nothing was due in this range." : `${rate.completed} completed out of ${rate.due} due.`}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-secondary">Consistency</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{steady.rate == null ? "—" : `${Math.round(steady.rate * 100)}%`}</p>
          <p className="mt-2 text-sm text-secondary">{steady.elapsed === 0 ? "This range has not started." : `${steady.activeDays} of ${steady.elapsed} elapsed days had a completion.`}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-secondary">Streak</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{streak.days}</p>
          <p className="mt-2 text-sm text-secondary">{streak.ending ? `Ends ${formatDisplay(streak.ending, prefs.dateFormat)}.` : "No recent completion streak."}</p>
        </Panel>
      </div>
      <details className="mt-5 rounded-lg border border-line bg-surface px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">How this is calculated</summary>
        <div className="mt-3 space-y-2 text-sm text-secondary">
          <p>Completion rate = completed items ÷ items due on or before today, inside the selected range. Upcoming items are excluded so later work does not dilute the rate. Tasks without a due date are excluded because they were never planned for a day.</p>
          <p>Missed = due before today and not completed. Skipping a repeating occurrence counts as missed.</p>
          <p>Consistency = days with at least one completion ÷ days in the range that have already happened.</p>
          <p>Streak = consecutive days with at least one completion, ending today if you completed something today, otherwise ending yesterday.</p>
        </div>
      </details>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Completions</h2>
        <p className="mt-1 text-sm text-secondary">Counted on the day you checked the item off, not the day it was due.</p>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series}>
              <CartesianGrid stroke={colors.grid} vertical={false} />
              <XAxis dataKey="label" stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} width={28} />
              <Tooltip />
              <Bar dataKey="count" fill={colors.bar} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel className="mt-5">
        <h2 className="text-lg font-semibold tracking-tight">Missed in this range</h2>
        {missed.length === 0 ? <p className="mt-3 text-sm text-secondary">No missed items in this range.</p> : (
          <ul className="mt-3 divide-y divide-line">
            {missed.slice(0, 30).map((item) => (
              <li key={`${item.taskId}-${item.date}-${item.outcome}`} className="flex justify-between gap-3 py-2 text-sm">
                <span>{item.title}</span>
                <span className="text-coral">{formatDisplay(item.date, prefs.dateFormat)} · {item.outcome}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-secondary">Open {rate.open}. Completed late {items.filter((item) => item.late).length}.</p>
      </Panel>
    </div>
  );
}
