import { useState } from "react";
import { toast } from "sonner";
import { Button, Field, Modal, controlClass } from "@/components/edge/ui";
import { isDay } from "@/lib/edge/dates";
import { parseMoney, parseScaled, formatScaled, formatQuantity } from "@/lib/edge/money";
import { useEdge, type ChallengeDraft, type EntryDraft, type TaskDraft, type TxnDraft } from "@/lib/edge/store";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  JOURNAL_CATEGORIES,
  JOURNAL_PROMPTS,
  PAYMENT_METHODS,
  TASK_CATEGORIES,
  type Priority,
  type RecurrenceFreq,
} from "@/lib/edge/types";

function tagsFrom(value: string): string[] {
  const tags: string[] = [];
  for (const part of value.split(",")) {
    const tag = part.trim().slice(0, 24);
    if (!tag || tags.some((item) => item.toLowerCase() === tag.toLowerCase())) continue;
    tags.push(tag);
    if (tags.length >= 12) break;
  }
  return tags;
}

export function ComposerHost({ today }: { today: string }) {
  const composer = useEdge((state) => state.composer);
  const setComposer = useEdge((state) => state.setComposer);
  const close = () => setComposer(null);
  return (
    <>
      {composer?.kind === "task" ? <TaskComposer id={composer.id} today={today} onClose={close} /> : null}
      {composer?.kind === "txn" ? <TxnComposer id={composer.id} preset={composer.txnKind} today={today} onClose={close} /> : null}
      {composer?.kind === "entry" ? <EntryComposer id={composer.id} today={today} onClose={close} /> : null}
      {composer?.kind === "challenge" ? <ChallengeComposer id={composer.id} today={today} onClose={close} /> : null}
    </>
  );
}

function TaskComposer({ id, today, onClose }: { id?: string; today: string; onClose: () => void }) {
  const existing = useEdge((state) => state.tasks.find((task) => task.id === id));
  const addTask = useEdge((state) => state.addTask);
  const updateTask = useEdge((state) => state.updateTask);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? "medium");
  const [due, setDue] = useState(existing?.due ?? "");
  const [start, setStart] = useState(existing?.start ?? "");
  const [category, setCategory] = useState(existing?.category ?? "Personal");
  const [tags, setTags] = useState(existing?.tags.join(", ") ?? "");
  const [freq, setFreq] = useState<RecurrenceFreq | "">(existing?.recurrence?.freq ?? "");
  const [interval, setInterval] = useState(String(existing?.recurrence?.interval ?? 1));
  const [error, setError] = useState("");

  const save = () => {
    if (!title.trim()) {
      setError("Add a title.");
      return;
    }
    if (due && !isDay(due)) {
      setError("Choose a valid due date.");
      return;
    }
    if (start && !isDay(start)) {
      setError("Choose a valid start date.");
      return;
    }
    const every = Number(interval);
    if (freq && (!Number.isInteger(every) || every < 1 || every > 99)) {
      setError("Repeat interval must be a whole number from 1 to 99.");
      return;
    }
    const anchor = due || today;
    const draft: TaskDraft = {
      title,
      description,
      priority,
      due: due || null,
      start: start || null,
      category,
      tags: tagsFrom(tags),
      recurrence: freq ? { freq, interval: every, anchor: start && start > anchor ? start : anchor } : null,
    };
    if (existing) updateTask(existing.id, draft);
    else addTask(draft);
    toast(existing ? "Task updated" : "Task added");
    onClose();
  };

  return (
    <Modal open title={existing ? "Edit task" : "New task"} description="A title is enough. Add a date if it should show up on a day." onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label="Title" error={error && !title.trim() ? error : undefined}>
          <input className={controlClass} value={title} onChange={(event) => setTitle(event.target.value)} autoFocus maxLength={200} />
        </Field>
        <Field label="Notes">
          <textarea className={`${controlClass} h-24 py-2`} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority">
            <select className={controlClass} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
          <Field label="Category">
            <input className={controlClass} list="task-categories" value={category} onChange={(event) => setCategory(event.target.value)} maxLength={80} />
            <datalist id="task-categories">
              {TASK_CATEGORIES.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </Field>
          <Field label="Due date">
            <input className={controlClass} type="date" value={due} onChange={(event) => setDue(event.target.value)} />
          </Field>
          <Field label="Start date">
            <input className={controlClass} type="date" value={start} onChange={(event) => setStart(event.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Repeats" hint="Leave this off for a one-time task.">
            <select className={controlClass} value={freq} onChange={(event) => setFreq(event.target.value as RecurrenceFreq | "")}>
              <option value="">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </Field>
          <Field label="Every">
            <input className={controlClass} inputMode="numeric" value={interval} onChange={(event) => setInterval(event.target.value)} disabled={!freq} />
          </Field>
        </div>
        <Field label="Tags" hint="Separate tags with commas.">
          <input className={controlClass} value={tags} onChange={(event) => setTags(event.target.value)} />
        </Field>
        {error && title.trim() ? <p role="alert" className="text-sm text-coral">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">Save task</Button>
        </div>
      </form>
    </Modal>
  );
}

function TxnComposer({
  id,
  preset,
  today,
  onClose,
}: {
  id?: string;
  preset?: "income" | "expense";
  today: string;
  onClose: () => void;
}) {
  const existing = useEdge((state) => state.txns.find((txn) => txn.id === id));
  const decimals = useEdge((state) => state.prefs.decimals);
  const addTxn = useEdge((state) => state.addTxn);
  const updateTxn = useEdge((state) => state.updateTxn);
  const [kind, setKind] = useState<"income" | "expense">(existing?.kind ?? preset ?? "expense");
  const [amount, setAmount] = useState(existing ? formatScaled(existing.amount, decimals, false) : "");
  const [date, setDate] = useState(existing?.date ?? today);
  const [category, setCategory] = useState(existing?.category ?? (kind === "income" ? "Salary" : "Food"));
  const [note, setNote] = useState(existing?.note ?? "");
  const [method, setMethod] = useState(existing?.method ?? "Card");
  const [tags, setTags] = useState(existing?.tags.join(", ") ?? "");
  const [error, setError] = useState("");

  const save = () => {
    const parsed = parseMoney(amount, decimals);
    if (parsed == null) {
      setError(decimals === 0 ? "Enter an amount greater than zero, with no decimals." : `Enter an amount greater than zero, with at most ${decimals} decimal places.`);
      return;
    }
    if (!isDay(date)) {
      setError("Choose a valid date.");
      return;
    }
    if (!category.trim()) {
      setError("Add a category.");
      return;
    }
    const draft: TxnDraft = {
      kind,
      amount: parsed,
      date,
      category: category.trim(),
      note,
      method,
      tags: tagsFrom(tags),
    };
    if (existing) updateTxn(existing.id, draft);
    else addTxn(draft);
    toast(existing ? "Transaction updated" : kind === "income" ? "Income added" : "Expense added");
    onClose();
  };

  return (
    <Modal open title={existing ? "Edit transaction" : kind === "income" ? "Add income" : "Add expense"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label="Type">
          <select
            className={controlClass}
            value={kind}
            onChange={(event) => {
              const next = event.target.value as "income" | "expense";
              setKind(next);
              setCategory(next === "income" ? "Salary" : "Food");
            }}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </Field>
        <Field label="Amount" error={error || undefined}>
          <input className={controlClass} inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <input className={controlClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label="Category">
            <input className={controlClass} list="money-categories" value={category} onChange={(event) => setCategory(event.target.value)} maxLength={80} />
            <datalist id="money-categories">
              {(kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </Field>
          <Field label="Payment method">
            <input className={controlClass} list="methods" value={method} onChange={(event) => setMethod(event.target.value)} maxLength={40} />
            <datalist id="methods">
              {PAYMENT_METHODS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </Field>
          <Field label="Tags">
            <input className={controlClass} value={tags} onChange={(event) => setTags(event.target.value)} />
          </Field>
        </div>
        <Field label="Note">
          <input className={controlClass} value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}

function EntryComposer({ id, today, onClose }: { id?: string; today: string; onClose: () => void }) {
  const existing = useEdge((state) => state.entries.find((entry) => entry.id === id));
  const addEntry = useEdge((state) => state.addEntry);
  const updateEntry = useEdge((state) => state.updateEntry);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [date, setDate] = useState(existing?.date ?? today);
  const [category, setCategory] = useState(existing?.category ?? "Journal");
  const [tags, setTags] = useState(existing?.tags.join(", ") ?? "");
  const [error, setError] = useState("");

  const save = () => {
    if (!title.trim() && !body.trim()) {
      setError("Write a title or a note.");
      return;
    }
    if (!isDay(date)) {
      setError("Choose a valid date.");
      return;
    }
    const draft: EntryDraft = { title, body, date, category, tags: tagsFrom(tags) };
    if (existing) updateEntry(existing.id, draft);
    else addEntry(draft);
    toast(existing ? "Entry updated" : "Entry saved");
    onClose();
  };

  return (
    <Modal open wide title={existing ? "Edit entry" : "New entry"} description="Prompts are optional. Use one only if it helps." onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="flex flex-wrap gap-2">
          {JOURNAL_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="rounded-full border border-line px-3 py-1 text-xs text-secondary hover:bg-sunken"
              onClick={() => setBody((current) => (current.trim() ? `${current.trim()}\n\n${prompt}\n` : `${prompt}\n`))}
            >
              {prompt}
            </button>
          ))}
        </div>
        <Field label="Title">
          <input className={controlClass} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} autoFocus />
        </Field>
        <Field label="Entry" error={error || undefined}>
          <textarea className={`${controlClass} min-h-64 py-3 font-serif text-lg leading-relaxed`} value={body} onChange={(event) => setBody(event.target.value)} maxLength={100000} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Date">
            <input className={controlClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label="Category">
            <input className={controlClass} list="journal-categories" value={category} onChange={(event) => setCategory(event.target.value)} />
            <datalist id="journal-categories">
              {JOURNAL_CATEGORIES.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </Field>
          <Field label="Tags">
            <input className={controlClass} value={tags} onChange={(event) => setTags(event.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">Save entry</Button>
        </div>
      </form>
    </Modal>
  );
}

function ChallengeComposer({ id, today, onClose }: { id?: string; today: string; onClose: () => void }) {
  const existing = useEdge((state) => state.challenges.find((challenge) => challenge.id === id));
  const addChallenge = useEdge((state) => state.addChallenge);
  const updateChallenge = useEdge((state) => state.updateChallenge);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [start, setStart] = useState(existing?.start ?? today);
  const [end, setEnd] = useState(existing?.end ?? today);
  const [measure, setMeasure] = useState<"total" | "daily">(existing?.measure ?? "total");
  const [target, setTarget] = useState(existing ? formatQuantity(existing.target) : "");
  const [unit, setUnit] = useState(existing?.unit ?? "times");
  const [error, setError] = useState("");

  const save = () => {
    if (!title.trim()) {
      setError("Add a title.");
      return;
    }
    const parsed = parseScaled(target, 2);
    if (parsed == null) {
      setError("Enter a target greater than zero.");
      return;
    }
    if (!isDay(start) || !isDay(end)) {
      setError("Choose valid dates.");
      return;
    }
    if (end < start) {
      setError("The end date must be on or after the start date.");
      return;
    }
    if (!unit.trim()) {
      setError("Name the unit, such as pages, minutes, or books.");
      return;
    }
    const draft: ChallengeDraft = {
      title,
      description,
      start,
      end,
      measure,
      target: parsed,
      unit,
    };
    if (existing) updateChallenge(existing.id, draft);
    else addChallenge(draft);
    toast(existing ? "Challenge updated" : "Challenge added");
    onClose();
  };

  return (
    <Modal
      open
      title={existing ? "Edit challenge" : "New challenge"}
      description={measure === "daily" ? "A day counts when the log reaches the daily target." : "Logs add up toward the total."}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label="Title" error={error || undefined}>
          <input className={controlClass} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} autoFocus />
        </Field>
        <Field label="Description">
          <textarea className={`${controlClass} h-20 py-2`} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} />
        </Field>
        <Field label="Measure">
          <select className={controlClass} value={measure} onChange={(event) => setMeasure(event.target.value as "total" | "daily")}>
            <option value="total">Cumulative total</option>
            <option value="daily">Daily target</option>
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={measure === "daily" ? "Daily target" : "Total target"}>
            <input className={controlClass} inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} />
          </Field>
          <Field label="Unit">
            <input className={controlClass} value={unit} onChange={(event) => setUnit(event.target.value)} maxLength={40} />
          </Field>
          <Field label="Start">
            <input className={controlClass} type="date" value={start} onChange={(event) => setStart(event.target.value)} />
          </Field>
          <Field label="End">
            <input className={controlClass} type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">Save challenge</Button>
        </div>
      </form>
    </Modal>
  );
}
