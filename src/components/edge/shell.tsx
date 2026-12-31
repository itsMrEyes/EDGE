import { Command } from "cmdk";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Flag,
  LayoutDashboard,
  ListChecks,
  Menu,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Wallet,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Toaster, toast } from "sonner";
import { ComposerHost } from "@/components/edge/composers";
import { Button, Mark } from "@/components/edge/ui";
import { formatDisplay, todayISO } from "@/lib/edge/dates";
import { hasSample, notices } from "@/lib/edge/logic";
import { hydrateEdge, useEdge, useHydrateEdge } from "@/lib/edge/store";
import { cn } from "@/lib/utils";
import { createContext, useContext } from "react";

const TodayContext = createContext("");

export function useToday(): string {
  return useContext(TodayContext);
}

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/finance", label: "Finance", icon: Wallet },
  { to: "/performance", label: "Performance", icon: Activity },
  { to: "/challenges", label: "Challenges", icon: Flag },
  { to: "/journal", label: "Journal", icon: BookOpen },
  { to: "/reports", label: "Reports", icon: BarChart3 },
] as const;

export function AppFrame({ children }: { children: ReactNode }) {
  const hydrated = useHydrateEdge();
  const welcomed = useEdge((state) => state.prefs.welcomed);
  const theme = useEdge((state) => state.prefs.theme);
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    void hydrateEdge();
    const update = () => setToday(todayISO());
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem("edge-theme", theme);
    } catch {
      /* ignore quota or private mode */
    }
  }, [hydrated, theme]);

  if (!hydrated || !today) return <Skeleton />;
  if (!welcomed) return <Welcome today={today} />;

  return (
    <TodayContext.Provider value={today}>
      <Frame today={today}>{children}</Frame>
      <ComposerHost today={today} />
      <Toaster position="bottom-right" theme={theme} />
    </TodayContext.Provider>
  );
}

function Skeleton() {
  return (
    <div aria-busy="true" className="min-h-screen bg-canvas px-6 py-10 md:px-12">
      <span className="sr-only">Loading EDGE</span>
      <div className="h-4 w-24 rounded bg-sunken" />
      <div className="mt-8 h-10 w-72 max-w-full rounded bg-sunken" />
      <div className="mt-4 h-4 w-96 max-w-full rounded bg-sunken" />
      <div className="mt-10 h-48 max-w-3xl rounded-lg bg-sunken" />
    </div>
  );
}

function Welcome({ today }: { today: string }) {
  const begin = useEdge((state) => state.begin);
  const loadSample = useEdge((state) => state.loadSample);
  const [name, setName] = useState("");

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-brand px-6 py-10 text-on-brand md:px-14 md:py-14">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-lime text-lime-ink">
            <Mark className="size-6" />
          </span>
          <span className="text-sm font-medium tracking-[0.18em]">EDGE</span>
        </div>
        <div className="my-16">
          <p className="text-sm text-lime">Personal operating system</p>
          <h1 className="mt-4 font-serif text-6xl leading-none md:text-7xl">EDGE</h1>
          <p className="mt-4 text-2xl font-semibold tracking-tight italic text-on-brand/80">Own your direction.</p>
        </div>
        <ul className="space-y-2 text-sm text-on-brand/75">
          <li>Measure what matters.</li>
          <li>Keep every record on this device.</li>
          <li>Improve from what you actually did.</li>
        </ul>
      </section>
      <section className="flex items-center bg-canvas px-6 py-12 md:px-14">
        <div className="w-full max-w-md">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Begin with a private workspace.</h2>
          <p className="mt-3 text-sm text-secondary">
            Tasks, money, challenges, and your journal stay in this browser. EDGE does not upload them.
          </p>
          <label className="mt-8 block text-sm font-medium text-ink" htmlFor="edge-name">
            What should EDGE call you?
          </label>
          <input
            id="edge-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Optional"
            className="mt-1.5 h-11 w-full rounded-md border border-line bg-surface px-3 text-sm outline-none"
            maxLength={40}
          />
          <div className="mt-6 flex flex-col gap-3">
            <Button variant="primary" onClick={() => begin(name)}>
              Start with an empty workspace
            </Button>
            <Button variant="secondary" onClick={() => loadSample(today, name)}>
              Explore with sample records
            </Button>
          </div>
          <p className="mt-4 text-xs text-secondary">
            Sample records are fictional and labeled. You can remove them later without touching anything you add. Today is{" "}
            {formatDisplay(today, "long")}.
          </p>
        </div>
      </section>
    </div>
  );
}

function Frame({ today, children }: { today: string; children: ReactNode }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const compact = useEdge((state) => state.sidebarCompact);
  const toggleSidebar = useEdge((state) => state.toggleSidebar);
  const prefs = useEdge((state) => state.prefs);
  const tasks = useEdge((state) => state.tasks);
  const txns = useEdge((state) => state.txns);
  const budgets = useEdge((state) => state.budgets);
  const challenges = useEdge((state) => state.challenges);
  const entries = useEdge((state) => state.entries);
  const setComposer = useEdge((state) => state.setComposer);
  const removeSample = useEdge((state) => state.removeSample);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const title = NAV.find((item) => item.to === pathname)?.label ?? (pathname === "/settings" ? "Settings" : "EDGE");
  const sample = hasSample({ tasks, txns, budgets, challenges, entries });
  const noteItems = notices(tasks, txns, budgets, challenges, today);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setQuickOpen(false);
    setNotesOpen(false);
  }, [pathname]);

  return (
    <div className="edge-frame min-h-screen text-ink">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="flex min-h-screen">
        <aside
          className={cn(
            "edge-sidebar no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r md:flex",
            compact ? "w-16" : "w-60",
          )}
        >
          <Sidebar compact={compact} pathname={pathname} onNavigate={() => undefined} />
        </aside>
        {menuOpen ? (
          <div className="no-print fixed inset-0 z-40 md:hidden">
            <button type="button" className="absolute inset-0 bg-brand/40" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
            <aside className="edge-sidebar absolute inset-y-0 left-0 flex w-72 flex-col shadow-soft">
              <Sidebar compact={false} pathname={pathname} onNavigate={() => setMenuOpen(false)} />
            </aside>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="edge-topbar no-print sticky top-0 z-30 flex h-[4.5rem] items-center gap-2 border-b px-3 backdrop-blur-xl md:px-7">
            <button type="button" className="inline-flex size-11 items-center justify-center rounded-md hover:bg-sunken md:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Menu className="size-5" />
            </button>
            <button type="button" className="hidden size-11 items-center justify-center rounded-md hover:bg-sunken md:inline-flex" aria-label={compact ? "Expand sidebar" : "Compact sidebar"} onClick={toggleSidebar}>
              <PanelLeft className="size-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold tracking-tight">{title}</p>
              <p className="truncate text-xs text-secondary">{formatDisplay(today, prefs.dateFormat)}</p>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <button type="button" className="edge-search inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm text-secondary" onClick={() => setSearchOpen(true)}>
                <Search className="size-4" />
                <span className="hidden min-w-32 text-left lg:inline">Search anything…</span>
                <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] text-secondary lg:inline">⌘ K</kbd>
              </button>
              <div className="relative">
                <button type="button" className="inline-flex size-11 items-center justify-center rounded-md hover:bg-sunken" aria-expanded={notesOpen} aria-label="Notifications" onClick={() => setNotesOpen((open) => !open)}>
                  <Bell className="size-5" />
                  {noteItems.length > 0 ? <span className="absolute top-2 right-2 size-2 rounded-full bg-coral" /> : null}
                </button>
                {notesOpen ? (
                  <div className="absolute right-0 z-40 mt-1 w-80 rounded-lg border border-line bg-surface p-3 shadow-soft">
                    <p className="text-sm font-medium">Needs attention</p>
                    {noteItems.length === 0 ? (
                      <p className="mt-2 text-sm text-secondary">Nothing needs attention.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {noteItems.map((note) => (
                          <li key={note.id}>
                            <button
                              type="button"
                              className="block w-full rounded-md px-2 py-2 text-left hover:bg-sunken"
                              onClick={() => {
                                const href = note.href;
                                if (href === "/tasks" || href === "/finance" || href === "/challenges") void navigate({ to: href });
                                setNotesOpen(false);
                              }}
                            >
                              <span className={cn("block text-sm", note.tone === "coral" && "text-coral")}>{note.title}</span>
                              <span className="block text-xs text-secondary">{note.detail}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>
              <div className="relative">
                <Button variant="primary" size="sm" aria-expanded={quickOpen} onClick={() => setQuickOpen((open) => !open)}>
                  <Plus className="size-4" />
                  Add
                </Button>
                {quickOpen ? (
                  <div className="absolute right-0 z-40 mt-1 w-52 rounded-lg border border-line bg-surface p-1 shadow-soft">
                    {(
                      [
                        ["Task", { kind: "task" as const }],
                        ["Expense", { kind: "txn" as const, txnKind: "expense" as const }],
                        ["Income", { kind: "txn" as const, txnKind: "income" as const }],
                        ["Journal entry", { kind: "entry" as const }],
                        ["Challenge", { kind: "challenge" as const }],
                      ] as const
                    ).map(([label, composer]) => (
                      <button
                        key={label}
                        type="button"
                        className="flex h-10 w-full items-center rounded-md px-3 text-left text-sm hover:bg-sunken"
                        onClick={() => {
                          setComposer(composer);
                          setQuickOpen(false);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </header>
          <main id="content" className="edge-content mx-auto flex-1 px-4 py-6 md:px-7 md:py-8 lg:px-9">
            {sample ? (
              <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-sunken px-4 py-3 text-sm">
                <p>Sample records are fictional. Anything you add yourself is kept if you remove them.</p>
                <button
                  type="button"
                  className="font-medium underline"
                  onClick={() => {
                    removeSample();
                    toast("Sample records removed");
                  }}
                >
                  Remove sample
                </button>
              </div>
            ) : null}
            {children}
          </main>
        </div>
      </div>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

function Sidebar({
  compact,
  pathname,
  onNavigate,
}: {
  compact: boolean;
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <>
      <div className={cn("flex items-center gap-3 px-4 py-6", compact && "justify-center")}>
        <span className="flex size-10 items-center justify-center rounded-xl bg-lime text-lime-ink shadow-sm">
          <Mark className="size-5" />
        </span>
        {compact ? null : (
          <div>
            <p className="text-[15px] font-bold tracking-[0.18em]">EDGE</p>
            <p className="text-xs text-secondary">Own your direction</p>
          </div>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-2" aria-label="Primary">
        {NAV.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              title={compact ? item.label : undefined}
              onClick={onNavigate}
              className={cn(
                "edge-nav-link flex h-11 items-center gap-3 rounded-xl px-3 text-sm",
                active ? "bg-lime text-lime-ink" : "text-ink hover:bg-sunken",
                compact && "justify-center px-0",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {compact ? <span className="sr-only">{item.label}</span> : item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-2 pb-4">
        <Link
          to="/settings"
          aria-current={pathname === "/settings" ? "page" : undefined}
          title={compact ? "Settings" : undefined}
          onClick={onNavigate}
          className={cn(
            "edge-nav-link flex h-11 items-center gap-3 rounded-xl px-3 text-sm",
            pathname === "/settings" ? "bg-lime text-lime-ink" : "text-ink hover:bg-sunken",
            compact && "justify-center px-0",
          )}
        >
          <Settings className="size-4" />
          {compact ? <span className="sr-only">Settings</span> : "Settings"}
        </Link>
      </div>
    </>
  );
}

function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const tasks = useEdge((state) => state.tasks);
  const entries = useEdge((state) => state.entries);
  const txns = useEdge((state) => state.txns);
  const setComposer = useEdge((state) => state.setComposer);
  const go = (to: string) => {
    void navigate({ to });
    onOpenChange(false);
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search EDGE"
      overlayClassName="no-print fixed inset-0 z-50 bg-brand/40"
      contentClassName="no-print fixed top-[12vh] left-1/2 z-50 w-[min(36rem,calc(100vw-1.5rem))] -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-soft"
    >
      <Command.Input placeholder="Search tasks, money, notes…" className="h-12 w-full border-b border-line bg-transparent px-4 text-sm outline-none" />
      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-secondary">Nothing matches.</Command.Empty>
        <Command.Group heading="Go to" className="text-xs text-secondary">
          {[...NAV, { to: "/settings", label: "Settings", icon: Settings }].map((item) => (
            <Command.Item key={item.to} value={`go ${item.label}`} onSelect={() => go(item.to)} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm text-ink aria-selected:bg-sunken">
              {item.label}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Create">
          <Command.Item value="create task" onSelect={() => { setComposer({ kind: "task" }); onOpenChange(false); }} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm aria-selected:bg-sunken">
            New task
          </Command.Item>
          <Command.Item value="create expense" onSelect={() => { setComposer({ kind: "txn", txnKind: "expense" }); onOpenChange(false); }} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm aria-selected:bg-sunken">
            New expense
          </Command.Item>
          <Command.Item value="create journal" onSelect={() => { setComposer({ kind: "entry" }); onOpenChange(false); }} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm aria-selected:bg-sunken">
            New journal entry
          </Command.Item>
        </Command.Group>
        <Command.Group heading="Tasks">
          {tasks.slice(0, 30).map((task) => (
            <Command.Item key={task.id} value={`task ${task.title} ${task.category}`} onSelect={() => go("/tasks")} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm aria-selected:bg-sunken">
              {task.title}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Journal">
          {entries.slice(0, 20).map((entry) => (
            <Command.Item key={entry.id} value={`journal ${entry.title} ${entry.body}`} onSelect={() => go("/journal")} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm aria-selected:bg-sunken">
              {entry.title || "Untitled entry"}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Money">
          {txns.slice(0, 20).map((txn) => (
            <Command.Item key={txn.id} value={`money ${txn.category} ${txn.note}`} onSelect={() => go("/finance")} className="flex h-10 cursor-pointer items-center rounded-md px-3 text-sm aria-selected:bg-sunken">
              {txn.category} · {txn.note || txn.kind}
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}

export function toastSaved(message: string): void {
  toast(message);
}
