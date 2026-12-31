import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/edge/ui";
import { formatDisplay } from "@/lib/edge/dates";
import { missedDates, relevantOccurrence } from "@/lib/edge/logic";
import { useEdge } from "@/lib/edge/store";
import type { DateFormat, Task } from "@/lib/edge/types";
import { cn } from "@/lib/utils";

export function TaskRow({ task, today, dateFormat }: { task: Task; today: string; dateFormat: DateFormat }) {
  const completeRelevant = useEdge((state) => state.completeRelevant);
  const revertComplete = useEdge((state) => state.revertComplete);
  const archiveTask = useEdge((state) => state.archiveTask);
  const restoreTask = useEdge((state) => state.restoreTask);
  const deleteTask = useEdge((state) => state.deleteTask);
  const skipEarlier = useEdge((state) => state.skipEarlier);
  const setComposer = useEdge((state) => state.setComposer);
  const [confirm, setConfirm] = useState(false);
  const occurrence = relevantOccurrence(task, today);
  const done = task.recurrence ? occurrence.state === "done" || (occurrence.date != null && task.completions.includes(occurrence.date) && occurrence.state !== "overdue" && occurrence.state !== "open") : task.status === "done";
  const checked = task.recurrence ? Boolean(occurrence.date && task.completions.includes(occurrence.date)) : task.status === "done";
  const missed = task.recurrence ? missedDates(task, today).length : 0;
  const dueLabel = occurrence.date ? formatDisplay(occurrence.date, dateFormat) : "No date";

  return (
    <div className={cn("flex gap-3 border-b border-line py-3 last:border-b-0", task.status === "archived" && "opacity-70")}>
      <input
        type="checkbox"
        className="mt-1 size-4 accent-lime-ink"
        checked={checked}
        disabled={task.status === "archived" || occurrence.state === "upcoming"}
        aria-label={checked ? `Mark ${task.title} not done` : `Mark ${task.title} done`}
        onChange={() => {
          if (checked && occurrence.date) {
            revertComplete(task.id, task.recurrence ? occurrence.date : task.completedOn ?? occurrence.date);
            toast("Moved back to open");
            return;
          }
          const undo = completeRelevant(task.id, today);
          if (!undo) return;
          toast("Marked done", {
            action: { label: "Undo", onClick: () => revertComplete(undo.id, undo.date) },
          });
        }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className={cn("font-medium", done && "text-secondary line-through")}>{task.title}</p>
          <span className="text-xs text-secondary">{task.category}</span>
          <span className="text-xs text-secondary">{task.priority}</span>
          {task.recurrence ? <span className="text-xs text-secondary">Repeats {task.recurrence.freq}</span> : null}
          {task.origin === "sample" ? <span className="text-xs text-secondary">Sample</span> : null}
        </div>
        {task.description ? <p className="mt-1 line-clamp-2 text-sm text-secondary">{task.description}</p> : null}
        <p className={cn("mt-1 text-xs", occurrence.state === "overdue" ? "text-coral" : "text-secondary")}>
          {occurrence.state === "overdue" ? `Overdue · ${dueLabel}` : occurrence.state === "unscheduled" ? "Unscheduled" : dueLabel}
          {missed > 1 ? ` · ${missed} earlier misses` : ""}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="text-xs font-medium text-ink underline" onClick={() => setComposer({ kind: "task", id: task.id })}>
            Edit
          </button>
          {missed > 1 ? (
            <button type="button" className="text-xs font-medium text-ink underline" onClick={() => skipEarlier(task.id, today)}>
              Skip earlier misses
            </button>
          ) : null}
          {task.status === "archived" ? (
            <button type="button" className="text-xs font-medium text-ink underline" onClick={() => restoreTask(task.id)}>
              Restore
            </button>
          ) : (
            <button type="button" className="text-xs font-medium text-ink underline" onClick={() => archiveTask(task.id, today)}>
              Archive
            </button>
          )}
          {confirm ? (
            <span className="flex items-center gap-2 text-xs">
              Delete this task?
              <Button size="sm" variant="danger" onClick={() => deleteTask(task.id)}>
                Delete
              </Button>
              <Button size="sm" onClick={() => setConfirm(false)}>
                Keep
              </Button>
            </span>
          ) : (
            <button type="button" className="text-xs font-medium text-coral underline" onClick={() => setConfirm(true)}>
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
