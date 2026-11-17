import { useState } from "react";
import { Check, ClipboardCopy, Mic, Sparkles, Square, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SLOT_META,
  STRIP_LABEL,
  applySchedule,
  buildFamilyUpdate,
  formatTime,
  markFromCaregiver,
  mealPhrase,
  parsePrescription,
  plainLabel,
  type LogEntry,
  type NalamState,
  type Pill,
} from "@/lib/nalam";
import { useSpeech } from "@/hooks/use-speech";
import { STATUS_INK, STATUS_TINT, StatusBadge, StripVisual } from "./pill-visuals";

const EXAMPLE =
  "Metformin 500mg morning after breakfast, Dolo 650mg afternoon after lunch, Amlodipine 5mg night after dinner";

interface Props {
  state: NalamState;
  setState: (s: NalamState) => void;
  onReset: () => void;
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

export function CaregiverMode({ state, setState, onReset }: Props) {
  const [text, setText] = useState("");
  const speech = useSpeech();
  const taken = state.pills.filter((p) => p.status === "taken").length;

  const createSchedule = () => {
    const pills = parsePrescription(text);
    if (pills.length === 0) {
      toast.error("I couldn't find any medicines", {
        description: "Try something like “Metformin 500mg morning after breakfast”.",
      });
      return;
    }
    setState(applySchedule(state, pills, new Date()));
    setText("");
    toast.success(`Today's schedule is ready — ${pills.length} medicine${pills.length === 1 ? "" : "s"}`);
  };

  const dictate = () => {
    if (speech.state === "listening") {
      speech.stop();
      return;
    }
    if (!speech.canListen) {
      toast("Voice typing isn't available in this browser", { description: "Please type or paste instead." });
      return;
    }
    speech.listen(
      (t) => setText((prev) => (prev ? `${prev}, ${t}` : t)),
      (code) => {
        if (code !== "no-speech") toast.error("Couldn't hear that — please try again.");
      },
    );
  };

  const copyUpdate = async () => {
    const ok = await copyText(buildFamilyUpdate(state, new Date()));
    if (ok) toast.success("Family update copied", { description: "Paste it into WhatsApp." });
    else toast.error("Couldn't copy — please try again.");
  };

  return (
    <div className="flex flex-col gap-5 pb-10">
      <section className="animate-rise rounded-3xl border border-border bg-card p-5 shadow-card">
        <h2 className="text-xl font-bold">Quick-Add Prescription</h2>
        <p className="mt-1 text-base text-muted-foreground">
          Paste or speak the doctor's instructions. We'll build today's pill cards.
        </p>
        <div className="relative mt-4">
          <textarea
            value={speech.state === "listening" && speech.interim ? `${text}${text ? ", " : ""}${speech.interim}` : text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder={EXAMPLE}
            className="w-full resize-none rounded-2xl border border-input bg-background px-4 py-3 pr-16 text-lg leading-relaxed placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            onClick={dictate}
            aria-label={speech.state === "listening" ? "Stop dictation" : "Dictate instructions"}
            className={cn(
              "absolute right-3 top-3 flex size-11 items-center justify-center rounded-full transition-colors",
              speech.state === "listening"
                ? "bg-missed text-status-on"
                : "bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground",
            )}
          >
            {speech.state === "listening" ? <Square className="size-4 fill-current" /> : <Mic className="size-5" />}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            onClick={createSchedule}
            disabled={!text.trim()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-display text-lg font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary-deep disabled:opacity-40"
          >
            <Sparkles className="size-5" aria-hidden />
            Create Daily Schedule
          </button>
          <button
            onClick={() => setText(EXAMPLE)}
            className="text-base font-semibold text-primary underline-offset-4 hover:underline"
          >
            Use example
          </button>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-xl font-bold">Today's Pill Checklist</h2>
          <span className="text-base font-semibold text-muted-foreground">
            {taken} of {state.pills.length} taken
          </span>
        </div>
        <ul className="flex flex-col gap-3">
          {state.pills.map((p) => (
            <PillRow
              key={p.id}
              pill={p}
              onMark={(status) => setState(markFromCaregiver(state, p.id, status, new Date()))}
            />
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Family Peace-of-Mind Log</h2>
            <p className="text-sm text-muted-foreground">Every voice check-in, as it happens.</p>
          </div>
          <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-taken-ink">
            <span className="size-2 rounded-full bg-taken animate-pulse" aria-hidden /> Live
          </span>
        </div>
        <ol className="mt-4 space-y-3" aria-live="polite">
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

function PillRow({ pill, onMark }: { pill: Pill; onMark: (s: "taken" | "missed" | "pending") => void }) {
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
  const dot = { voice: "bg-primary", manual: "bg-due", system: "bg-upcoming" }[entry.via];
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
