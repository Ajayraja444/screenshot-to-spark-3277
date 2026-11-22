import { useState, type ReactNode } from "react";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SLOT_META,
  STRIP_LABEL,
  mealPhrase,
  nextDuePill,
  plainLabel,
  respondToUtterance,
  takeWithinText,
  type Lang,
  type NalamState,
} from "@/lib/nalam";
import { PARENT_COPY } from "@/lib/nalam-copy";
import { useSpeech, type VoiceState } from "@/hooks/use-speech";
import { STATUS_TINT, StatusBadge, StripVisual } from "./pill-visuals";
import { DayTimeline } from "./DayTimeline";
import { AlarmControl } from "./AlarmControl";
import { LiveTalk } from "./LiveTalk";
import type { Alarms } from "@/hooks/use-push";

interface Props {
  state: NalamState;
  getState: () => NalamState | null;
  setState: (s: NalamState) => void;
  lang: Lang;
  now: Date;
  alarms: Alarms;
}

export function ParentMode({ state, getState, setState, lang, now, alarms }: Props) {
  const copy = PARENT_COPY[lang];
  const speech = useSpeech();
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");

  const say = (text: string) => {
    setReply(text);
    speech.speak(text);
  };

  const handleUtterance = (text: string) => {
    const current = getState() ?? state;
    setHeard(text);
    const result = respondToUtterance(current, text, lang, new Date());
    setState(result.state);
    say(result.reply);
  };

  const onMic = () => {
    if (speech.state !== "idle") {
      speech.stop();
      return;
    }
    if (!speech.canListen) {
      toast("Voice input isn't available in this browser", {
        description: "Tap one of the sample questions above instead.",
      });
      handleUtterance(copy.chips[0]);
      return;
    }
    setHeard("");
    setReply("");
    speech.listen(handleUtterance, (code) => {
      if (code === "not-allowed" || code === "service-not-allowed") say(copy.micBlocked);
      else say(copy.didntHear);
    });
  };

  const liveHeard = speech.state === "listening" ? speech.interim : heard;
  const showReply = Boolean(reply) && speech.state !== "listening";

  return (
    <div className="flex flex-1 flex-col gap-3 pb-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 lg:pb-8">
      <div className="flex flex-col gap-3 lg:gap-4">
      <div className="hidden md:block">
        <DayTimeline state={state} now={now} />
      </div>
      <NextMedicineCard state={state} lang={lang} />
      {(alarms.status === "off" || alarms.status === "busy") && (
        <div className="rounded-3xl border border-border bg-card p-3 shadow-soft">
          <p className="mb-2 px-1 text-base font-semibold text-foreground">🔔 {copy.alarmPrompt}</p>
          <AlarmControl state={state} lang={lang} alarms={alarms} compact />
        </div>
      )}

      <LiveTalk state={state} lang={lang} />

      <p className="hidden font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground lg:block">
        {copy.trySaying}
      </p>
      <section aria-label={copy.trySaying} className="flex flex-wrap gap-2">
        {copy.chips.map((c) => (
          <button
            key={c}
            onClick={() => {
              speech.stop();
              handleUtterance(c);
            }}
            className="rounded-full border border-border bg-card px-3.5 py-2 text-left text-[0.95rem] lg:px-4 lg:py-2.5 lg:text-base font-semibold text-foreground shadow-soft transition-colors hover:border-primary hover:bg-primary-soft active:scale-[0.98]"
          >
            “{c}”
          </button>
        ))}
      </section>
      </div>

      <MicButton
        voice={speech.state}
        onClick={onMic}
        label={copy.tap}
        hint={speech.state === "listening" ? copy.listening : speech.state === "speaking" ? copy.speaking : copy.tapHint}
        subtitle={
          liveHeard || showReply ? (
            <div aria-live="polite" className="animate-rise space-y-2 text-left">
              {liveHeard && (
                <p className="text-base text-primary-foreground/80">
                  <span className="font-semibold">{copy.youSaid}:</span> “{liveHeard}”
                </p>
              )}
              {showReply && (
                <div>
                  <div className="mb-1 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-primary-foreground/75">
                    {copy.nalamSays}
                    {speech.state === "speaking" && <SoundBars />}
                  </div>
                  <p className="font-display text-[1.35rem] font-medium leading-snug">{reply}</p>
                </div>
              )}
            </div>
          ) : null
        }
      />
    </div>
  );
}

function NextMedicineCard({ state, lang }: { state: NalamState; lang: Lang }) {
  const copy = PARENT_COPY[lang];
  const next = nextDuePill(state.pills);

  if (!next) {
    return (
      <section className={cn("animate-rise rounded-3xl p-4 shadow-card", STATUS_TINT.taken)}>
        <div className="flex items-center gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-card text-4xl shadow-soft">
            ✅
          </span>
          <div>
            <StatusBadge status="taken" />
            <h2 className="mt-2 text-2xl font-bold text-taken-ink">{copy.allDoneTitle}</h2>
            <p className="text-lg text-foreground">{copy.allDoneBody}</p>
          </div>
        </div>
      </section>
    );
  }

  const slot = SLOT_META[next.slot];
  return (
    <section
      key={next.id}
      aria-label={copy.nextMedicine}
      className={cn("animate-rise rounded-3xl p-4 shadow-card", STATUS_TINT[next.status])}
    >
      <div className="flex items-center justify-between">
        <p className="font-display text-xs font-semibold uppercase tracking-wider text-due-ink">
          {copy.nextMedicine}
        </p>
        <StatusBadge status={next.status} size="lg" />
      </div>
      <div className="mt-3 flex items-center gap-4">
        <span className="flex size-[4.5rem] shrink-0 items-center justify-center rounded-full bg-card text-[2.6rem] shadow-soft">
          {slot.icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-[1.75rem] font-bold leading-tight text-foreground">{mealPhrase(next)}</h2>
          <div className="mt-1.5 flex items-center gap-2">
            <StripVisual strip={next.strip} size="sm" />
            <span className="text-lg font-bold text-foreground">{STRIP_LABEL[next.strip]}</span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[1.05rem] leading-snug text-foreground">
        {mealPhrase(next)} • {STRIP_LABEL[next.strip]} • <strong>{plainLabel(next.name)}</strong>{" "}
        <span className="text-muted-foreground">
          ({next.name}
          {next.dose ? ` ${next.dose}` : ""})
        </span>
      </p>
      <p className="mt-2 w-fit rounded-2xl bg-card/80 px-3 py-1.5 text-base font-semibold leading-snug text-foreground">
        ⏳ {takeWithinText(state, next.slot, lang)}
      </p>
    </section>
  );
}

function MicButton({
  voice,
  onClick,
  label,
  hint,
  subtitle,
}: {
  voice: VoiceState;
  onClick: () => void;
  label: string;
  hint: string;
  subtitle: ReactNode;
}) {
  const active = voice !== "idle";
  const compact = Boolean(subtitle);
  return (
    <button
      onClick={onClick}
      aria-label={active ? "Stop" : label}
      className="relative flex min-h-[42dvh] flex-1 flex-col lg:sticky lg:top-28 lg:h-[calc(100dvh-9rem)] lg:max-h-[780px] lg:min-h-[520px] items-center justify-center gap-5 overflow-hidden rounded-[2.5rem] bg-primary px-6 py-6 text-primary-foreground shadow-mic transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
    >
      {subtitle && <div className="w-full">{subtitle}</div>}
      <span className={cn("relative flex items-center justify-center", compact ? "size-24" : "size-32")}>
        {active &&
          [0, 0.85, 1.7].map((d) => (
            <span
              key={d}
              aria-hidden
              className="absolute inset-0 rounded-full border-2 border-primary-foreground/50 bg-primary-foreground/5 animate-ripple"
              style={{ animationDelay: `${d}s` }}
            />
          ))}
        <span
          className={cn(
            "relative flex size-full items-center justify-center rounded-full bg-primary-deep ring-8 ring-primary-foreground/10",
            !active && "animate-breathe",
          )}
        >
          {voice === "speaking" ? (
            <SoundBars large />
          ) : voice === "listening" ? (
            <Square className="size-10 fill-current" aria-hidden />
          ) : (
            <Mic className={compact ? "size-11" : "size-14"} strokeWidth={2.2} aria-hidden />
          )}
        </span>
      </span>
      <span className="text-center">
        <span className={cn("block font-display font-bold tracking-wide", compact ? "text-2xl" : "text-[2.1rem]")}>
          {label}
        </span>
        <span className="mt-1 block text-lg leading-snug text-primary-foreground/85">{hint}</span>
      </span>
    </button>
  );
}

function SoundBars({ large = false }: { large?: boolean }) {
  return (
    <span aria-hidden className={cn("flex items-center", large ? "h-14 gap-1.5" : "h-4 gap-0.5")}>
      {[0, 0.2, 0.4, 0.1, 0.3].map((d, i) => (
        <span
          key={i}
          className={cn("h-full origin-center rounded-full bg-current animate-wave", large ? "w-2" : "w-1")}
          style={{ animationDelay: `${d}s` }}
        />
      ))}
    </span>
  );
}
