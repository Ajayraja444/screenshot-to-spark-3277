import { useState, type ReactNode } from "react";
import { BellRing, CalendarPlus, Flame, Hourglass, Minus, PackageOpen, Plus, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  MISS_AFTER_CHOICES,
  SLOTS,
  SLOT_META,
  addMinutesHHMM,
  adherencePercent,
  durationLabel,
  formatHHMM,
  setMissAfter,
  buildCalendarFile,
  setReminderTime,
  setStock,
  stockList,
  streakDays,
  weekSummary,
  type Lang,
  type NalamState,
  type TimeSlot,
} from "@/lib/nalam";
import { downloadText } from "@/lib/image-file";
import type { Alarms } from "@/hooks/use-push";
import { AlarmControl } from "./AlarmControl";

interface Props {
  state: NalamState;
  setState: (s: NalamState) => void;
}

function CardTitle({ icon, title, sub }: { icon: ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">{icon}</span>
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

export function StatsStrip({ state, now }: { state: NalamState; now: Date }) {
  const week = weekSummary(state, now);
  const taken = state.pills.filter((p) => p.status === "taken").length;
  const missed = state.pills.filter((p) => p.status === "missed").length;
  const low = stockList(state).filter((s) => s.low).length;
  const stats = [
    { label: "Taken today", value: `${taken}/${state.pills.length}`, tone: "bg-taken-soft text-taken-ink" },
    { label: "7-day score", value: `${adherencePercent(week)}%`, tone: "bg-primary-soft text-primary-deep" },
    { label: "Day streak", value: `${streakDays(week)} 🔥`, tone: "bg-sun-soft text-due-ink" },
    {
      label: missed ? "Missed today" : "Refills due",
      value: String(missed || low),
      tone: missed || low ? "bg-missed-soft text-missed-ink" : "bg-upcoming-soft text-upcoming-ink",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className={cn("animate-rise rounded-3xl p-4 shadow-soft", s.tone)}>
          <p className="font-display text-[1.7rem] font-bold leading-none tabular-nums">{s.value}</p>
          <p className="mt-1.5 text-sm font-semibold opacity-90">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

export function WeeklyProgress({ state, now }: { state: NalamState; now: Date }) {
  const week = weekSummary(state, now);
  const pct = adherencePercent(week);
  const streak = streakDays(week);
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-card">
      <CardTitle icon={<TrendingUp className="size-5" aria-hidden />} title="This week" sub="How regularly medicines were taken" />
      <div className="mt-5 flex h-36 items-end gap-2" role="img" aria-label={`Medicines taken ${pct}% of the time this week`}>
        {week.map((d) => {
          const ratio = d.total ? d.taken / d.total : 0;
          const full = d.total > 0 && d.taken === d.total;
          return (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">{d.total ? `${d.taken}/${d.total}` : "–"}</span>
              <div className="relative flex h-24 w-full max-w-10 items-end overflow-hidden rounded-xl bg-muted">
                <div
                  className={cn("w-full rounded-xl transition-[height] duration-700", full ? "bg-taken" : ratio > 0 ? "bg-due" : "bg-transparent")}
                  style={{ height: `${Math.max(ratio * 100, d.total ? 6 : 0)}%` }}
                />
              </div>
              <span className={cn("text-sm font-semibold", d.isToday ? "text-primary" : "text-muted-foreground")}>
                {d.isToday ? "Today" : d.label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-primary-soft px-3 py-1.5 text-sm font-semibold text-primary-deep">{pct}% taken on time</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-3 py-1.5 text-sm font-semibold text-due-ink">
          <Flame className="size-4" aria-hidden /> {streak} day{streak === 1 ? "" : "s"} in a row
        </span>
      </div>
    </section>
  );
}

export function ReminderCard({
  state,
  setState,
  onTest,
  lang,
  alarms,
}: Props & { onTest: (slot: TimeSlot) => void; lang: Lang; alarms: Alarms }) {
  const exportCalendar = () => {
    downloadText("nalam-medicine-reminders.ics", buildCalendarFile(state, new Date()), "text/calendar");
    toast.success("Calendar file downloaded", { description: "Open it to add daily medicine alarms to your phone." });
  };

  const firstSlot = SLOTS.find((s) => state.pills.some((p) => p.slot === s && p.status !== "taken" && p.status !== "missed"));

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-card">
      <CardTitle
        icon={<BellRing className="size-5" aria-hidden />}
        title="Medicine times & alarms"
        sub="Set each session's time and how long a dose can be taken"
      />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {SLOTS.map((slot) => (
          <label key={slot} className="rounded-2xl bg-muted p-3 text-center">
            <span className="block text-2xl" aria-hidden>
              {SLOT_META[slot].icon}
            </span>
            <span className="block font-display text-sm font-semibold">{SLOT_META[slot].label}</span>
            <input
              type="time"
              step={300}
              value={state.reminderTimes[slot]}
              onChange={(e) => setState(setReminderTime(state, slot, e.target.value))}
              aria-label={`${SLOT_META[slot].label} medicine time`}
              className="mt-1 w-full rounded-lg border border-input bg-card px-1 py-1 text-center text-base font-semibold"
            />
            <span className="mt-1 block text-xs font-semibold text-muted-foreground">
              until {formatHHMM(addMinutesHHMM(state.reminderTimes[slot], state.missAfterMin))}
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-border p-3">
        <p className="flex items-center gap-2 font-display text-base font-semibold">
          <Hourglass className="size-4 text-primary" aria-hidden /> Time to take each dose
        </p>
        <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Time to take each dose">
          {MISS_AFTER_CHOICES.map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={state.missAfterMin === m}
              onClick={() => setState(setMissAfter(state, m, new Date()))}
              className={cn(
                "rounded-full border-2 py-2 font-display text-base font-semibold transition-colors",
                state.missAfterMin === m
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-primary",
              )}
            >
              {m / 60} hr{m === 60 ? "" : "s"}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Not taken within {durationLabel(state.missAfterMin)} of its time? It's marked <span className="font-semibold text-missed-ink">Missed</span> automatically and shows in the family log.
        </p>
      </div>

      <div className="mt-4">
        <AlarmControl state={state} lang={lang} alarms={alarms} />
      </div>
      <button
        onClick={exportCalendar}
        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-primary/40 px-4 py-2.5 font-display text-base font-semibold text-primary hover:border-primary"
      >
        <CalendarPlus className="size-5" aria-hidden /> Also add to phone calendar
      </button>
      <p className="mt-3 text-sm text-muted-foreground">
        Phone alarms ring at each time, and again halfway through the window if the dose is still not taken.
      </p>
      {firstSlot && (
        <button onClick={() => onTest(firstSlot)} className="mt-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Preview the {SLOT_META[firstSlot].label.toLowerCase()} reminder
        </button>
      )}
    </section>
  );
}

export function StockCard({ state, setState }: Props) {
  const list = stockList(state);
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-card">
      <CardTitle icon={<PackageOpen className="size-5" aria-hidden />} title="Tablets at home" sub="Counts down each time a dose is taken" />
      {list.length === 0 ? (
        <p className="mt-4 text-base text-muted-foreground">Scan a prescription to start tracking how many tablets are left.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {list.map((s) => (
            <li key={s.name} className={cn("flex items-center gap-3 rounded-2xl p-3", s.low ? "bg-missed-soft" : "bg-muted")}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{s.name}</p>
                <p className={cn("text-sm font-semibold", s.low ? "text-missed-ink" : "text-muted-foreground")}>
                  {s.low ? `Refill soon · about ${s.daysLeft} day${s.daysLeft === 1 ? "" : "s"} left` : `About ${s.daysLeft} days left`}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setState(setStock(state, s.name, s.left - 1, new Date()))}
                  aria-label={`One less ${s.name}`}
                  className="flex size-9 items-center justify-center rounded-full bg-card shadow-soft"
                >
                  <Minus className="size-4" />
                </button>
                {editing === s.name ? (
                  <input
                    autoFocus
                    type="number"
                    defaultValue={s.left}
                    aria-label={`${s.name} tablets left`}
                    onBlur={(e) => {
                      setState(setStock(state, s.name, Number(e.target.value) || 0, new Date()));
                      setEditing(null);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    className="w-14 rounded-lg border border-input bg-card px-1 py-1 text-center text-lg font-bold"
                  />
                ) : (
                  <button onClick={() => setEditing(s.name)} className="w-14 text-center font-display text-xl font-bold tabular-nums" aria-label={`Edit ${s.name} count`}>
                    {s.left}
                  </button>
                )}
                <button
                  onClick={() => {
                    setState(setStock(state, s.name, s.left + 10, new Date()));
                    toast.success(`Added 10 ${s.name}`);
                  }}
                  aria-label={`Add 10 ${s.name}`}
                  className="flex h-9 items-center gap-0.5 rounded-full bg-primary px-3 text-sm font-bold text-primary-foreground shadow-soft"
                >
                  <Plus className="size-4" />
                  10
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
