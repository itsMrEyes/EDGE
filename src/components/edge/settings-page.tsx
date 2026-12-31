import { useState } from "react";
import { toast } from "sonner";
import { Button, Field, PageIntro, Panel, controlClass } from "@/components/edge/ui";
import { parseBackup } from "@/lib/edge/backup";
import { downloadText } from "@/lib/edge/csv";
import { useEdge } from "@/lib/edge/store";
import { CURRENCY_PRESETS, WIDGET_LABELS, type WeekStart } from "@/lib/edge/types";

export function SettingsPage() {
  const prefs = useEdge((state) => state.prefs);
  const updatePrefs = useEdge((state) => state.updatePrefs);
  const moveWidget = useEdge((state) => state.moveWidget);
  const toggleWidget = useEdge((state) => state.toggleWidget);
  const exportData = useEdge((state) => state.exportData);
  const restoreBackup = useEdge((state) => state.restoreBackup);
  const clearRecords = useEdge((state) => state.clearRecords);
  const recovery = useEdge((state) => state.recovery);
  const [phrase, setPhrase] = useState("");
  const [restoreError, setRestoreError] = useState("");
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null);

  return (
    <div className="space-y-5">
      <PageIntro title="Settings" lede="Appearance, currency, and the copy of your data that you control." />
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Appearance</h2>
        <div className="mt-4 flex gap-2">
          <Button variant={prefs.theme === "light" ? "primary" : "secondary"} onClick={() => updatePrefs({ theme: "light" })}>Light</Button>
          <Button variant={prefs.theme === "dark" ? "primary" : "secondary"} onClick={() => updatePrefs({ theme: "dark" })}>Dark</Button>
        </div>
        <div className="mt-4 max-w-sm">
          <Field label="Your name" hint="Used only in the greeting.">
            <input className={controlClass} value={prefs.name} maxLength={40} onChange={(event) => updatePrefs({ name: event.target.value })} />
          </Field>
        </div>
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Currency and dates</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Currency" hint="Changing decimals does not convert existing amounts. Export a backup first.">
            <select
              className={controlClass}
              value={CURRENCY_PRESETS.some((item) => item.code === prefs.currencyCode) ? prefs.currencyCode : "custom"}
              onChange={(event) => {
                const preset = CURRENCY_PRESETS.find((item) => item.code === event.target.value);
                if (!preset) return;
                updatePrefs({
                  currencyCode: preset.code,
                  currencySymbol: preset.symbol,
                  currencyPosition: preset.position,
                  decimals: preset.decimals,
                });
              }}
            >
              {CURRENCY_PRESETS.map((item) => (
                <option key={item.code} value={item.code}>{item.label}</option>
              ))}
              <option value="custom">Custom</option>
            </select>
          </Field>
          <Field label="Symbol">
            <input className={controlClass} value={prefs.currencySymbol} maxLength={12} onChange={(event) => updatePrefs({ currencySymbol: event.target.value, currencyCode: "CUSTOM" })} />
          </Field>
          <Field label="Symbol position">
            <select className={controlClass} value={prefs.currencyPosition} onChange={(event) => updatePrefs({ currencyPosition: event.target.value as "prefix" | "suffix" })}>
              <option value="suffix">After the amount</option>
              <option value="prefix">Before the amount</option>
            </select>
          </Field>
          <Field label="Decimal places">
            <select className={controlClass} value={String(prefs.decimals)} onChange={(event) => updatePrefs({ decimals: Number(event.target.value) })}>
              {[0, 1, 2, 3].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="Date format">
            <select className={controlClass} value={prefs.dateFormat} onChange={(event) => updatePrefs({ dateFormat: event.target.value as "medium" | "long" | "iso" })}>
              <option value="medium">16 Dec 2026</option>
              <option value="long">Wednesday 16 December 2026</option>
              <option value="iso">2026-12-16</option>
            </select>
          </Field>
          <Field label="Week starts on">
            <select className={controlClass} value={String(prefs.weekStartsOn)} onChange={(event) => updatePrefs({ weekStartsOn: Number(event.target.value) as WeekStart })}>
              <option value="6">Saturday</option>
              <option value="0">Sunday</option>
              <option value="1">Monday</option>
            </select>
          </Field>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={prefs.grouping} onChange={(event) => updatePrefs({ grouping: event.target.checked })} />
          Group thousands
        </label>
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Overview panels</h2>
        <ul className="mt-4 space-y-2">
          {prefs.widgets.map((widget) => (
            <li key={widget.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
              <span className="text-sm">{WIDGET_LABELS[widget.id]}</span>
              <span className="flex gap-2">
                <Button size="sm" onClick={() => moveWidget(widget.id, -1)}>Up</Button>
                <Button size="sm" onClick={() => moveWidget(widget.id, 1)}>Down</Button>
                <Button size="sm" onClick={() => toggleWidget(widget.id)}>{widget.visible ? "Hide" : "Show"}</Button>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Backup</h2>
        <p className="mt-2 text-sm text-secondary">A backup is a JSON file of everything EDGE has saved in this browser. Restoring replaces the current records after you confirm.</p>
        {recovery ? <p className="mt-3 text-sm text-coral">A previous save could not be read. A raw copy is still in this browser under the key edge-os-v1-unreadable.</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => {
              const file = exportData();
              downloadText(`edge-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(file, null, 2), "application/json");
              toast("Backup downloaded");
            }}
          >
            Download backup
          </Button>
          {recovery ? (
            <Button
              onClick={() => {
                const raw = localStorage.getItem("edge-os-v1-unreadable");
                if (!raw) return;
                downloadText("edge-unreadable-backup.txt", raw, "text/plain");
              }}
            >
              Download unreadable copy
            </Button>
          ) : null}
        </div>
        <Field label="Restore from file" hint="Choose an EDGE backup file.">
          <input
            className="mt-1 block text-sm"
            type="file"
            accept="application/json,.json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                const parsed = parseBackup(JSON.parse(await file.text()));
                if ("error" in parsed) {
                  setRestoreError(parsed.error);
                  setPending(null);
                  return;
                }
                setRestoreError("");
                setPending(parsed);
              } catch {
                setRestoreError("This file is not valid JSON.");
                setPending(null);
              }
            }}
          />
        </Field>
        {restoreError ? <p role="alert" className="mt-2 text-sm text-coral">{restoreError}</p> : null}
        {pending && "data" in pending ? (
          <div className="mt-3 rounded-md border border-line p-3 text-sm">
            <p>Replace current records with {pending.data.tasks.length} tasks, {pending.data.txns.length} transactions, {pending.data.challenges.length} challenges, and {pending.data.entries.length} journal entries?</p>
            <div className="mt-3 flex gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  restoreBackup(pending.data);
                  setPending(null);
                  toast("Backup restored");
                }}
              >
                Replace records
              </Button>
              <Button onClick={() => setPending(null)}>Cancel</Button>
            </div>
          </div>
        ) : null}
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">Erase records</h2>
        <p className="mt-2 text-sm text-secondary">This deletes tasks, transactions, budgets, challenges, and journal entries. Appearance settings stay. Type CLEAR to confirm.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input className={`${controlClass} max-w-40`} value={phrase} onChange={(event) => setPhrase(event.target.value)} aria-label="Type CLEAR to confirm" />
          <Button
            variant="danger"
            disabled={phrase !== "CLEAR"}
            onClick={() => {
              clearRecords();
              setPhrase("");
              toast("Records deleted");
            }}
          >
            Delete records
          </Button>
        </div>
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold tracking-tight">About</h2>
        <div className="mt-3 space-y-2 text-sm text-secondary">
          <p>EDGE keeps your records in this browser on this device. Journal entries, finances, and tasks are not uploaded.</p>
          <p>The app works from what is already loaded. Clearing site data, or using another browser, will not see these records unless you restore a backup.</p>
          <p>EDGE 1.0 · Own your direction.</p>
        </div>
      </Panel>
    </div>
  );
}
