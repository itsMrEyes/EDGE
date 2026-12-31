import { useMemo, useState } from "react";
import { useToday } from "@/components/edge/shell";
import { TaskRow } from "@/components/edge/task-row";
import { Button, EmptyState, PageIntro, Segmented, controlClass } from "@/components/edge/ui";
import { relevantOccurrence } from "@/lib/edge/logic";
import { useEdge } from "@/lib/edge/store";

type Filter = "today" | "upcoming" | "overdue" | "unscheduled" | "open" | "done" | "archived";

export function TasksPage() {
  const today = useToday();
  const tasks = useEdge((state) => state.tasks);
  const dateFormat = useEdge((state) => state.prefs.dateFormat);
  const setComposer = useEdge((state) => state.setComposer);
  const [filter, setFilter] = useState<Filter>("today");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"due" | "priority" | "updated">("due");

  const counts = useMemo(() => {
    const tally = { today: 0, upcoming: 0, overdue: 0, unscheduled: 0, open: 0, done: 0, archived: 0 };
    for (const task of tasks) {
      const state = relevantOccurrence(task, today).state;
      if (state === "archived") tally.archived += 1;
      if (state === "done") tally.done += 1;
      if (state === "open") tally.today += 1;
      if (state === "upcoming") tally.upcoming += 1;
      if (state === "overdue") tally.overdue += 1;
      if (state === "unscheduled") tally.unscheduled += 1;
      if (state === "open" || state === "overdue" || state === "upcoming" || state === "unscheduled") tally.open += 1;
    }
    return tally;
  }, [tasks, today]);

  const visible = tasks
    .filter((task) => {
      const state = relevantOccurrence(task, today).state;
      if (filter === "today") return state === "open";
      if (filter === "open") return state === "open" || state === "overdue" || state === "upcoming" || state === "unscheduled";
      return state === filter;
    })
    .filter((task) => {
      const haystack = `${task.title} ${task.description} ${task.category} ${task.tags.join(" ")}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    })
    .sort((a, b) => {
      if (sort === "priority") return { high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority];
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      const ad = relevantOccurrence(a, today).date ?? "9999-99-99";
      const bd = relevantOccurrence(b, today).date ?? "9999-99-99";
      return ad.localeCompare(bd);
    });

  return (
    <div>
      <PageIntro
        title="Tasks"
        lede="Today, what is late, and what is still ahead. Repeating tasks stay as one record and move forward when you complete the current day."
        actions={<Button variant="primary" onClick={() => setComposer({ kind: "task" })}>New task</Button>}
      />
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label="Task views"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "today", label: `Today ${counts.today}` },
            { value: "overdue", label: `Overdue ${counts.overdue}` },
            { value: "upcoming", label: `Upcoming ${counts.upcoming}` },
            { value: "unscheduled", label: `Unscheduled ${counts.unscheduled}` },
            { value: "open", label: `Open ${counts.open}` },
            { value: "done", label: `Done ${counts.done}` },
            { value: "archived", label: `Archived ${counts.archived}` },
          ]}
        />
        <div className="flex gap-2">
          <input className={`${controlClass} w-48`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
          <select className={controlClass} value={sort} aria-label="Sort tasks" onChange={(event) => setSort(event.target.value as "due" | "priority" | "updated")}>
            <option value="due">Sort by date</option>
            <option value="priority">Sort by priority</option>
            <option value="updated">Sort by updated</option>
          </select>
        </div>
      </div>
      <div className="mt-4">
        {visible.length === 0 ? (
          <EmptyState
            title="Nothing in this view"
            body={tasks.length === 0 ? "Add the first thing that actually needs doing." : "Try another view, or clear the search."}
            action={tasks.length === 0 ? <Button variant="primary" onClick={() => setComposer({ kind: "task" })}>New task</Button> : undefined}
          />
        ) : (
          visible.slice(0, 80).map((task) => <TaskRow key={task.id} task={task} today={today} dateFormat={dateFormat} />)
        )}
      </div>
    </div>
  );
}
