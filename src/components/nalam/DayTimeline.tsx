import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { SLOTS, SLOT_META, formatHHMM, type NalamState, type PillStatus, type TimeSlot } from "@/lib/nalam";

function greeting(h: number) {
  if (h < 12) return { text: "Good morning", icon: "☀️" };
  if (h < 17) return { text: "Good afternoon", icon: "🌤️" };
  return { text: "Good evening", icon: "🌙" };
}

function slotStatus(state: NalamState, slot: TimeSlot): PillStatus | "none" {
  const ps = state.pills.filter((p) => p.slot === slot);
  if (!ps.length) return "none";
  if (ps.every((p) => p.status === "taken")) return "taken";
  if (ps.some((p) => p.status === "due")) return "due";
  if (ps.some((p) => p.status === "missed")) return "missed";
  return "upcoming";
}

const DOT: Record<PillStatus | "none", string> = {
  taken: "bg-taken text-status-on",
  due: "bg-due text-status-on",
  upcoming: "bg-upcoming-soft text-upcoming-ink",
  missed: "bg-missed text-status-on",
  none: "bg-muted text-muted-foreground",
};

export function ProgressRing({ value, total, size = 76 }: { value: number; total: number; size?: number }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={7} className="fill-none stroke-primary-foreground/20" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="fill-none stroke-primary-foreground transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center font-display leading-none">
        <span className="text-xl font-bold">
          {value}/{total}
        </span>
        <span className="mt-0.5 text-[0.7rem] font-semibold uppercase tracking-wide opacity-80">taken</span>
      </span>
    </div>
  );
}

/** Greeting, today's progress and the morning / afternoon / night timeline. */
export function DayTimeline({ state, now, compact = false }: { state: NalamState; now: Date; compact?: boolean }) {
  const g = greeting(now.getHours());
  const taken = state.pills.filter((p) => p.status === "taken").length;
  return (
    <section className="animate-rise overflow-hidden rounded-3xl bg-hero p-5 text-primary-foreground shadow-lift">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider opacity-80">{format(now, "EEEE, d MMMM")}</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-[1.7rem]">
            {g.text} {g.icon}
          </h2>
          {!compact && (
            <p className="mt-1 text-base opacity-90">
              {taken === state.pills.length && state.pills.length > 0
                ? "Every medicine is done for today."
                : `${state.pills.length - taken} medicine${state.pills.length - taken === 1 ? "" : "s"} left today.`}
            </p>
          )}
        </div>
        <ProgressRing value={taken} total={state.pills.length} />
      </div>
      <ol className="mt-5 grid grid-cols-3 gap-2">
        {SLOTS.map((slot) => {
          const st = slotStatus(state, slot);
          const meta = SLOT_META[slot];
          return (
            <li key={slot} className="rounded-2xl bg-primary-foreground/10 p-2.5 text-center ring-1 ring-primary-foreground/15">
              <span className={cn("mx-auto flex size-10 items-center justify-center rounded-full text-xl", DOT[st])}>
                {st === "taken" ? "✓" : meta.icon}
              </span>
              <p className="mt-1.5 font-display text-sm font-semibold">{meta.label}</p>
              <p className="text-xs opacity-80">{formatHHMM(state.reminderTimes[slot])}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
