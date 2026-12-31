import { useState } from "react";
import { toast } from "sonner";
import { useToday } from "@/components/edge/shell";
import { Button, EmptyState, Meter, PageIntro, Panel, controlClass } from "@/components/edge/ui";
import { formatDisplay } from "@/lib/edge/dates";
import { challengeProgress } from "@/lib/edge/logic";
import { formatQuantity, parseScaled } from "@/lib/edge/money";
import { useEdge } from "@/lib/edge/store";
import type { Challenge } from "@/lib/edge/types";

export function ChallengesPage() {
  const today = useToday();
  const challenges = useEdge((state) => state.challenges);
  const prefs = useEdge((state) => state.prefs);
  const setComposer = useEdge((state) => state.setComposer);
  const setStatus = useEdge((state) => state.setChallengeStatus);
  const logChallenge = useEdge((state) => state.logChallenge);
  const deleteChallenge = useEdge((state) => state.deleteChallenge);
  const deleteLog = useEdge((state) => state.deleteChallengeLog);
  const active = challenges.filter((challenge) => challenge.status === "active");
  const paused = challenges.filter((challenge) => challenge.status === "paused");
  const past = challenges.filter((challenge) => challenge.status === "completed");

  return (
    <div>
      <PageIntro
        title="Challenges"
        lede="A challenge is a target with a start and an end. Progress comes only from the logs you enter."
        actions={<Button variant="primary" onClick={() => setComposer({ kind: "challenge" })}>New challenge</Button>}
      />
      {challenges.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No challenges yet" body="Examples: finish 12 books, walk 30 minutes a day, or keep a savings target." action={<Button variant="primary" onClick={() => setComposer({ kind: "challenge" })}>New challenge</Button>} />
        </div>
      ) : null}
      <div className="mt-6 space-y-4">
        {active.map((challenge) => (
          <ChallengeCard key={challenge.id} challenge={challenge} today={today} dateFormat={prefs.dateFormat} onEdit={() => setComposer({ kind: "challenge", id: challenge.id })} onStatus={setStatus} onLog={logChallenge} onDelete={deleteChallenge} onDeleteLog={deleteLog} />
        ))}
      </div>
      {paused.length > 0 ? <Section title="Paused" items={paused} today={today} /> : null}
      {past.length > 0 ? <Section title="Completed" items={past} today={today} /> : null}
    </div>
  );
}

function Section({ title, items, today }: { title: string; items: Challenge[]; today: string }) {
  const dateFormat = useEdge((state) => state.prefs.dateFormat);
  const setStatus = useEdge((state) => state.setChallengeStatus);
  const setComposer = useEdge((state) => state.setComposer);
  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3">
        {items.map((challenge) => {
          const progress = challengeProgress(challenge, today);
          return (
            <Panel key={challenge.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{challenge.title}</h3>
                  <p className="text-sm text-secondary">{formatDisplay(challenge.start, dateFormat)} – {formatDisplay(challenge.end, dateFormat)}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setStatus(challenge.id, "active")}>Resume</Button>
                  <Button size="sm" onClick={() => setComposer({ kind: "challenge", id: challenge.id })}>Edit</Button>
                </div>
              </div>
              <p className="mt-3 text-sm tabular-nums text-secondary">{progress.label === "daily" ? `${progress.current} of ${progress.target} days` : `${formatQuantity(progress.current)} / ${formatQuantity(progress.target)} ${challenge.unit}`}</p>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

function ChallengeCard({
  challenge,
  today,
  dateFormat,
  onEdit,
  onStatus,
  onLog,
  onDelete,
  onDeleteLog,
}: {
  challenge: Challenge;
  today: string;
  dateFormat: "medium" | "long" | "iso";
  onEdit: () => void;
  onStatus: (id: string, status: Challenge["status"]) => void;
  onLog: (id: string, log: { date: string; value: number; note: string }) => void;
  onDelete: (id: string) => void;
  onDeleteLog: (id: string, date: string) => void;
}) {
  const progress = challengeProgress(challenge, today);
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const existing = challenge.logs.find((log) => log.date === date);

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{challenge.title}</h2>
          <p className="mt-1 text-sm text-secondary">{formatDisplay(challenge.start, dateFormat)} – {formatDisplay(challenge.end, dateFormat)} · {challenge.measure === "daily" ? `Daily ${formatQuantity(challenge.target)} ${challenge.unit}` : `Total ${formatQuantity(challenge.target)} ${challenge.unit}`}</p>
          {challenge.description ? <p className="mt-2 max-w-2xl text-sm text-secondary">{challenge.description}</p> : null}
          {challenge.origin === "sample" ? <p className="mt-1 text-xs text-secondary">Sample</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onEdit}>Edit</Button>
          <Button size="sm" onClick={() => onStatus(challenge.id, "paused")}>Pause</Button>
          <Button size="sm" onClick={() => onStatus(challenge.id, "completed")}>Complete</Button>
          <Button size="sm" variant="danger" onClick={() => { if (window.confirm("Delete this challenge and its logs?")) onDelete(challenge.id); }}>Delete</Button>
        </div>
      </div>
      <p className="mt-4 text-sm tabular-nums">{progress.label === "daily" ? `${progress.current} of ${progress.target} days met the target` : `${formatQuantity(progress.current)} of ${formatQuantity(progress.target)} ${challenge.unit}`}</p>
      <div className="mt-2"><Meter value={(progress.ratio ?? 0) * 100} label={`${challenge.title} progress`} /></div>
      <form
        className="mt-4 grid gap-2 md:grid-cols-[10rem_8rem_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          const parsed = parseScaled(value, 2, { allowZero: true });
          if (parsed == null) {
            setError("Enter a number, zero or greater.");
            return;
          }
          onLog(challenge.id, { date, value: parsed, note: note.trim() });
          setValue("");
          setNote("");
          setError("");
          toast(existing ? "Log updated" : "Progress logged");
        }}
      >
        <input className={controlClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Log date" />
        <input className={controlClass} inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} placeholder={challenge.unit} aria-label="Amount" />
        <input className={controlClass} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note, optional" aria-label="Log note" />
        <Button variant="primary" type="submit">{existing ? "Update log" : "Log"}</Button>
      </form>
      {error ? <p role="alert" className="mt-2 text-sm text-coral">{error}</p> : null}
      {challenge.logs.length > 0 ? (
        <ul className="mt-4 divide-y divide-line">
          {challenge.logs.slice(0, 8).map((log) => (
            <li key={log.date} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>{formatDisplay(log.date, dateFormat)} · {formatQuantity(log.value)} {challenge.unit}{log.note ? ` · ${log.note}` : ""}</span>
              <button type="button" className="text-xs text-coral underline" onClick={() => onDeleteLog(challenge.id, log.date)}>Remove</button>
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}
