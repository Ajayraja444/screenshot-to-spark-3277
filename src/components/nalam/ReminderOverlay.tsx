import { useEffect } from "react";
import { BellRing, Check, Clock, X } from "lucide-react";
import {
  SLOT_META,
  SNOOZE_MIN,
  STRIP_LABEL,
  formatHHMM,
  mealPhrase,
  pendingInSlot,
  plainLabel,
  replyReminder,
  type Lang,
  type NalamState,
  type TimeSlot,
} from "@/lib/nalam";
import { useSpeech } from "@/hooks/use-speech";
import { showSystemNotification } from "@/hooks/use-reminders";
import { StripVisual } from "./pill-visuals";

interface Props {
  state: NalamState;
  slot: TimeSlot;
  lang: Lang;
  onTaken: () => void;
  onSnooze: () => void;
  onClose: () => void;
}

const COPY: Record<Lang, { title: string; took: string; later: string; close: string }> = {
  en: { title: "Medicine time", took: "I took them", later: `Remind me in ${SNOOZE_MIN} min`, close: "Close" },
  ta: { title: "Maathirai time", took: "Saapten", later: `${SNOOZE_MIN} nimisham kazhichu`, close: "Moodu" },
  hi: { title: "Dawai ka samay", took: "Le li", later: `${SNOOZE_MIN} min baad yaad dilao`, close: "Band karo" },
};

export function ReminderOverlay({ state, slot, lang, onTaken, onSnooze, onClose }: Props) {
  const speech = useSpeech();
  const pills = pendingInSlot(state, slot);
  const meta = SLOT_META[slot];
  const copy = COPY[lang];
  const message = replyReminder(slot, pills, lang);

  useEffect(() => {
    if (document.hidden) showSystemNotification(`💊 ${meta.label} medicine time`, message, `nalam-${slot}`);
    const t = window.setTimeout(() => speech.speak(message), 350);
    return () => {
      window.clearTimeout(t);
      speech.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="reminder-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-3 backdrop-blur-sm sm:items-center sm:p-6"
    >
      <div className="animate-pop w-full max-w-md overflow-hidden rounded-[2rem] bg-card shadow-lift">
        <div className="relative bg-hero px-6 pb-6 pt-7 text-center text-primary-foreground">
          <button
            onClick={onClose}
            aria-label={copy.close}
            className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-primary-foreground/15 hover:bg-primary-foreground/25"
          >
            <X className="size-5" />
          </button>
          <span className="relative mx-auto flex size-20 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-primary-foreground/50 animate-ripple" aria-hidden />
            <span className="flex size-full items-center justify-center rounded-full bg-primary-deep text-4xl ring-8 ring-primary-foreground/10">
              {meta.icon}
            </span>
          </span>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-sm font-semibold uppercase tracking-wider opacity-85">
            <BellRing className="size-4" aria-hidden /> {formatHHMM(state.reminderTimes[slot])}
          </p>
          <h2 id="reminder-title" className="mt-1 text-[1.9rem] font-bold leading-tight">
            {copy.title}
          </h2>
          <p className="mt-2 text-lg leading-snug opacity-95">{message}</p>
        </div>

        <ul className="max-h-[32dvh] space-y-2 overflow-y-auto px-5 pt-5">
          {pills.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-due-soft p-3">
              <StripVisual strip={p.strip} size="sm" />
              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight text-foreground">
                  {STRIP_LABEL[p.strip]} · {plainLabel(p.name)}
                </p>
                <p className="text-base text-muted-foreground">
                  {p.name}
                  {p.dose ? ` ${p.dose}` : ""} · {mealPhrase(p)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="grid gap-2 p-5">
          <button
            onClick={onTaken}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-taken px-6 py-4 font-display text-xl font-bold text-status-on shadow-soft transition-transform active:scale-[0.98]"
          >
            <Check className="size-6" strokeWidth={3} aria-hidden /> {copy.took}
          </button>
          <button
            onClick={onSnooze}
            className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-card px-6 py-3 font-display text-lg font-semibold text-foreground hover:border-primary"
          >
            <Clock className="size-5" aria-hidden /> {copy.later}
          </button>
        </div>
      </div>
    </div>
  );
}
