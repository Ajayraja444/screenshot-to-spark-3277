import { ClipboardCopy, Check, X } from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SLOT_META,
  STRIP_LABEL,
  buildFamilyUpdate,
  doseWindowText,
  formatTime,
  markFromCaregiver,
  mealPhrase,
  plainLabel,
  type Lang,
  type LogEntry,
  type NalamState,
  type Pill,
  type TimeSlot,
} from "@/lib/nalam";
import { STATUS_INK, STATUS_TINT, StatusBadge, StripVisual } from "./pill-visuals";
import { ScanPrescription } from "./ScanPrescription";
import { ReminderCard, StatsStrip, StockCard, WeeklyProgress } from "./CareCards";
import type { Alarms } from "@/hooks/use-push";

interface Props {
  state: NalamState;
  setState: (s: NalamState) => void;
  onReset: () => void;
  onTestReminder: (slot: TimeSlot) => void;
  now: Date;
  lang: Lang;
  alarms: Alarms;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function CaregiverMode({ state, setState, onReset, onTestReminder, now, lang, alarms }: Props) {
  const taken = state.pills.filter((p) => p.status === "taken").length;

  const copyUpdate = async () => {
    const ok = await copyText(buildFamilyUpdate(state, new Date()));
    if (ok) toast.success("Family update copied", { description: "Paste it into WhatsApp." });
    else toast.error("Couldn't copy — please try again.");
  };

  return (
    <div className="flex flex-col gap-5 pb-10 lg:gap-6">
      <StatsStrip state={state} now={now} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <ScanPrescription state={state} setState={setState} />

          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-xl font-bold">Today's Pill Checklist</h2>
              <span className="text-base font-semibold text-muted-foreground">
                {taken} of {state.pills.length} taken
              </span>
            </div>
            {state.pills.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border p-6 text-center text-base text-muted-foreground">
                No medicines yet — scan a prescription above.
              </p>
            ) : (
              <ul className="grid gap-3">
                {state.pills.map((p) => (
                  <PillRow
                    key={p.id}
                    pill={p}
                    window={doseWindowText(state, p.slot)}
                    onMark={(status) => setState(markFromCaregiver(state, p.id, status, new Date()))}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <WeeklyProgress state={state} now={now} />
          <ReminderCard state={state} setState={setState} onTest={onTestReminder} lang={lang} alarms={alarms} />
          <StockCard state={state} setState={setState} />

          <section className="rounded-3xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Family Peace-of-Mind Log</h2>
                <p className="text-sm text-muted-foreground">Every check-in, as it happens.</p>
              </div>
              <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-taken-ink">
                <span className="size-2 rounded-full bg-taken animate-pulse" aria-hidden /> Live
              </span>
            </div>
            <ol className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1" aria-live="polite">
              {state.log.length === 0 && <li className="text-base text-muted-foreground">No check-ins yet today.</li>}
              {state.log.slice(0, 30).map((l) => (
                <LogRow key={l.id} entry={l} />
              ))}
            </ol>
            <button
              onClick={copyUpdate}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-primary px-6 py-3 font-display text-lg font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <ClipboardCopy className="size-5" aria-hidden />
              Copy Family Update
            </button>
          </section>
        </div>
      </div>

      <button
        onClick={() => {
          onReset();
          toast("Sample day restored");
        }}
        className="mx-auto text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline"
      >
        Reset to sample medicines
      </button>
    </div>
  );
}

function PillRow({
  pill,
  window,
  onMark,
}: {
  pill: Pill;
  window: string;
  onMark: (s: "taken" | "missed" | "pending") => void;
}) {
  const slot = SLOT_META[pill.slot];
  return (
    <li className={cn("rounded-3xl p-4 shadow-soft transition-colors", STATUS_TINT[pill.status])}>
      <div className="flex items-start gap-3">
        <StripVisual strip={pill.strip} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={cn("font-display text-base font-semibold", STATUS_INK[pill.status])}>
              {slot.icon} {slot.label} · {mealPhrase(pill)}
            </p>
            <StatusBadge status={pill.status} />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            {pill.name}
            {pill.dose && <span className="font-semibold text-muted-foreground"> {pill.dose}</span>}
          </p>
          <p className="text-base text-foreground">
            {STRIP_LABEL[pill.strip]} · {plainLabel(pill.name)}
            {pill.status === "taken" && pill.takenAt && (
              <span className="text-taken-ink"> · at {formatTime(pill.takenAt)}</span>
            )}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            ⏳ Take {window}
            {pill.endsOn && <> · Course ends {format(parseISO(pill.endsOn), "d MMM")}</>}
            {pill.note && <> · {pill.note}</>}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          onClick={() => onMark(pill.status === "taken" ? "pending" : "taken")}
          aria-pressed={pill.status === "taken"}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-full border-2 py-2 text-base font-semibold transition-colors",
            pill.status === "taken"
              ? "border-taken bg-taken text-status-on"
              : "border-taken/40 bg-card text-taken-ink hover:border-taken",
          )}
        >
          <Check className="size-4" aria-hidden /> Taken
        </button>
        <button
          onClick={() => onMark(pill.status === "missed" ? "pending" : "missed")}
          aria-pressed={pill.status === "missed"}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-full border-2 py-2 text-base font-semibold transition-colors",
            pill.status === "missed"
              ? "border-missed bg-missed text-status-on"
              : "border-missed/40 bg-card text-missed-ink hover:border-missed",
          )}
        >
          <X className="size-4" aria-hidden /> Missed
        </button>
      </div>
    </li>
  );
}

function LogRow({ entry }: { entry: LogEntry }) {
  const dot = { voice: "bg-primary", manual: "bg-due", system: "bg-upcoming", reminder: "bg-taken" }[entry.via];
  return (
    <li className="flex gap-3 animate-rise">
      <span className={cn("mt-2 size-2.5 shrink-0 rounded-full", dot)} aria-hidden />
      <p className="text-base leading-snug text-foreground">
        <span className="font-display font-semibold tabular-nums">{formatTime(entry.at)}</span>
        <span className="text-muted-foreground"> — </span>
        {entry.text}
      </p>
    </li>
  );
}
