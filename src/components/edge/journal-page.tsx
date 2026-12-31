import { format } from "date-fns";
import { useMemo, useState } from "react";
import { useToday } from "@/components/edge/shell";
import { Button, EmptyState, PageIntro, controlClass } from "@/components/edge/ui";
import { formatDisplay, monthGrid, shiftDay, weekdayLabels } from "@/lib/edge/dates";
import { useEdge } from "@/lib/edge/store";
import { cn } from "@/lib/utils";

export function JournalPage() {
  const today = useToday();
  const entries = useEdge((state) => state.entries);
  const prefs = useEdge((state) => state.prefs);
  const setComposer = useEdge((state) => state.setComposer);
  const deleteEntry = useEdge((state) => state.deleteEntry);
  const [cursor, setCursor] = useState(today);
  const [selected, setSelected] = useState(today);
  const [query, setQuery] = useState("");
  const days = monthGrid(cursor, prefs.weekStartsOn);
  const labels = weekdayLabels(prefs.weekStartsOn);
  const marked = useMemo(() => new Set(entries.map((entry) => entry.date)), [entries]);
  const searching = query.trim().length > 0;
  const visible = entries
    .filter((entry) => (searching ? true : entry.date === selected))
    .filter((entry) => `${entry.title} ${entry.body} ${entry.category} ${entry.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div>
      <PageIntro
        title="Journal"
        lede="Private notes on this device. Nothing here is sent anywhere."
        actions={<Button variant="primary" onClick={() => setComposer({ kind: "entry" })}>New entry</Button>}
      />
      <div className="mt-6 grid gap-6 lg:grid-cols-[18rem_1fr]">
        <div>
          <div className="flex items-center justify-between">
            <button type="button" className="h-11 px-2 text-sm" onClick={() => setCursor(shiftDay(`${cursor.slice(0, 7)}-01`, -1))}>Previous</button>
            <p className="text-sm font-medium">{format(new Date(Number(cursor.slice(0, 4)), Number(cursor.slice(5, 7)) - 1, 1), "MMMM yyyy")}</p>
            <button type="button" className="h-11 px-2 text-sm" onClick={() => setCursor(shiftDay(`${cursor.slice(0, 7)}-15`, 20))}>Next</button>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-xs text-secondary">
            {labels.map((label) => <div key={label}>{label}</div>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((day) => {
              const has = marked.has(day.date);
              const active = day.date === selected;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => { setSelected(day.date); setQuery(""); }}
                  className={cn(
                    "h-11 rounded-md text-sm tabular-nums",
                    active ? "bg-lime text-lime-ink" : "hover:bg-sunken",
                    !day.inMonth && "text-secondary",
                  )}
                  aria-pressed={active}
                  aria-label={day.date}
                >
                  <span className="block">{Number(day.date.slice(8))}</span>
                  {has ? <span className={cn("mx-auto block size-1 rounded-full", active ? "bg-lime-ink" : "bg-sage")} /> : null}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <input className={controlClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search entries" aria-label="Search journal" />
          <h2 className="mt-4 text-lg font-semibold tracking-tight">{searching ? "Search results" : formatDisplay(selected, prefs.dateFormat)}</h2>
          {visible.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title={entries.length === 0 ? "The journal is empty" : "Nothing on this day"}
                body="Write a few lines, or leave it. Prompts inside the editor are optional."
                action={<Button variant="primary" onClick={() => setComposer({ kind: "entry" })}>New entry</Button>}
              />
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {visible.map((entry) => (
                <li key={entry.id} className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl">{entry.title || "Untitled"}</h3>
                    <span className="text-xs text-secondary">{formatDisplay(entry.date, prefs.dateFormat)} · {entry.category}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap font-serif text-lg leading-relaxed">{entry.body}</p>
                  {entry.tags.length > 0 ? <p className="mt-3 text-xs text-secondary">{entry.tags.join(" · ")}</p> : null}
                  <div className="mt-3 flex gap-3">
                    <button type="button" className="text-xs underline" onClick={() => setComposer({ kind: "entry", id: entry.id })}>Edit</button>
                    <button
                      type="button"
                      className="text-xs text-coral underline"
                      onClick={() => {
                        if (window.confirm("Delete this journal entry? This cannot be undone.")) deleteEntry(entry.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
