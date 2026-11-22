import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, PhoneCall, PhoneOff, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildVoiceContext, type Lang, type NalamState } from "@/lib/nalam";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";

type Row = { id: number; role: "user" | "assistant"; text: string };

const COPY: Record<
  Lang,
  {
    title: string;
    sub: string;
    start: string;
    ending: string;
    connecting: string;
    listening: string;
    thinking: string;
    you: string;
    nalam: string;
    mute: string;
    unmute: string;
    end: string;
    play: string;
    retry: string;
    note: string;
  }
> = {
  en: {
    title: "More doubts? Talk live",
    sub: "Like a phone call — ask anything, Nalam answers aloud.",
    start: "Start live talk",
    ending: "Ending call…",
    connecting: "Connecting… allow the microphone",
    listening: "Nalam is listening — speak anytime",
    thinking: "Nalam is checking…",
    you: "You",
    nalam: "Nalam",
    mute: "Mute",
    unmute: "Unmute",
    end: "End call",
    play: "Tap to hear Nalam",
    retry: "Try again",
    note: "Nalam is a helper, not a doctor. For anything urgent, call your doctor.",
  },
  ta: {
    title: "Innum doubt irukka? Live-a pesunga",
    sub: "Phone call maadhiri — enna venaalum kelunga, Nalam pesi solluvaanga.",
    start: "Live pesa start pannunga",
    ending: "Call mudikkiradhu…",
    connecting: "Connect aagudhu… microphone-ku allow pannunga",
    listening: "Nalam kekkuraanga — eppo venaalum pesunga",
    thinking: "Nalam check panraanga…",
    you: "Neenga",
    nalam: "Nalam",
    mute: "Mute",
    unmute: "Unmute",
    end: "Call mudi",
    play: "Nalam kural ketka tap pannunga",
    retry: "Thirumba try pannunga",
    note: "Nalam oru helper, doctor illa. Urgent-a irundha doctor-a koopidunga.",
  },
  hi: {
    title: "Aur sawaal? Live baat kijiye",
    sub: "Phone call jaisa — kuch bhi poochiye, Nalam bolkar batayegi.",
    start: "Live baat shuru karein",
    ending: "Call khatam ho rahi hai…",
    connecting: "Connect ho raha hai… microphone allow kijiye",
    listening: "Nalam sun rahi hai — kabhi bhi boliye",
    thinking: "Nalam dekh rahi hai…",
    you: "Aap",
    nalam: "Nalam",
    mute: "Mute",
    unmute: "Unmute",
    end: "Call band karein",
    play: "Nalam ki awaaz sunne ke liye tap karein",
    retry: "Phir se try karein",
    note: "Nalam ek helper hai, doctor nahi. Zaroori baat ho to doctor ko call karein.",
  },
};

/** Real-time two-way voice call with Nalam for medicine doubts. Keep mounted while Parent Mode is open. */
export function LiveTalk({ state, lang }: { state: NalamState; lang: Lang }) {
  const copy = COPY[lang];
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(0);
  const stateRef = useRef(state);
  const langRef = useRef(lang);
  stateRef.current = state;
  langRef.current = lang;
  const listRef = useRef<HTMLOListElement>(null);

  const onEvent = useCallback((event: LiveEvent) => {
    if (
      event.type === "session.input_transcript.delta" ||
      event.type === "session.output_transcript.delta"
    ) {
      const delta = typeof event["delta"] === "string" ? (event["delta"] as string) : "";
      if (!delta) return;
      const role: Row["role"] =
        event.type === "session.input_transcript.delta" ? "user" : "assistant";
      if (role === "assistant") setThinking(false);
      setRows((prev) => {
        const last = prev.at(-1);
        if (last && last.role === role)
          return [...prev.slice(0, -1), { ...last, text: last.text + delta }];
        return [...prev, { id: nextId.current++, role, text: delta.trimStart() }].slice(-30);
      });
    } else if (event.type === "app.delegation.pending") {
      setThinking(true);
    } else if (event.type === "app.closed") {
      setThinking(false);
    }
  }, []);

  const call = useLiveVoice({
    onEvent,
    startPayload: () => ({
      lang: langRef.current,
      context: buildVoiceContext(stateRef.current, new Date()),
    }),
  });

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [rows]);

  const idle = call.status === "idle" || call.status === "closed";

  const begin = () => {
    setRows([]);
    setThinking(false);
    setOpen(true);
    call.start();
  };

  const end = () => {
    call.stop();
    setOpen(false);
  };

  return (
    <>
      <section className="rounded-3xl border border-primary/25 bg-primary-soft p-4 shadow-soft">
        <div className="flex items-start gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <PhoneCall className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-bold leading-tight text-primary-deep">{copy.title}</h2>
            <p className="mt-0.5 text-base text-foreground">{copy.sub}</p>
          </div>
        </div>
        <button
          onClick={begin}
          disabled={!idle}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 font-display text-lg font-bold text-primary-foreground shadow-soft transition-colors hover:bg-primary-deep disabled:opacity-70"
        >
          {call.status === "stopping" ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden /> {copy.ending}
            </>
          ) : (
            <>
              <PhoneCall className="size-5" aria-hidden /> {copy.start}
            </>
          )}
        </button>
        {/* Keep the audio element mounted for the whole call. */}
        <audio ref={call.audioRef} controls className="sr-only" aria-label="Nalam's voice" />
      </section>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.title}
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-3 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <div className="animate-pop flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-[2rem] bg-card shadow-lift">
            <div className="relative bg-hero px-6 pb-6 pt-7 text-center text-primary-foreground">
              <button
                onClick={end}
                aria-label={copy.end}
                className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-primary-foreground/15 hover:bg-primary-foreground/25"
              >
                <X className="size-5" />
              </button>
              <span className="relative mx-auto flex size-24 items-center justify-center">
                {call.status === "connected" &&
                  !call.muted &&
                  [0, 1].map((d) => (
                    <span
                      key={d}
                      aria-hidden
                      className="absolute inset-0 rounded-full border-2 border-primary-foreground/50 animate-ripple"
                      style={{ animationDelay: `${d}s` }}
                    />
                  ))}
                <span className="flex size-full items-center justify-center rounded-full bg-primary-deep ring-8 ring-primary-foreground/10">
                  {call.status === "connecting" ? (
                    <Loader2 className="size-10 animate-spin" aria-hidden />
                  ) : call.muted ? (
                    <MicOff className="size-10" aria-hidden />
                  ) : (
                    <Mic className="size-10" aria-hidden />
                  )}
                </span>
              </span>
              <p role="status" className="mt-4 font-display text-xl font-bold">
                {call.status === "connecting"
                  ? copy.connecting
                  : call.status === "stopping"
                    ? copy.ending
                    : thinking
                      ? copy.thinking
                      : call.status === "connected"
                        ? copy.listening
                        : copy.title}
              </p>
            </div>

            <ol
              ref={listRef}
              aria-live="polite"
              className="min-h-28 flex-1 space-y-3 overflow-y-auto px-5 py-4"
            >
              {rows.map((r) => (
                <li
                  key={r.id}
                  className={cn(
                    "max-w-[90%] rounded-2xl px-4 py-2.5 text-lg leading-snug",
                    r.role === "assistant"
                      ? "bg-primary-soft text-foreground"
                      : "ml-auto bg-muted text-foreground",
                  )}
                >
                  <span className="block font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {r.role === "assistant" ? copy.nalam : copy.you}
                  </span>
                  {r.text}
                </li>
              ))}
            </ol>

            {call.error && (
              <p
                role="alert"
                className="mx-5 mb-2 rounded-2xl bg-missed-soft px-4 py-3 text-base text-missed-ink"
              >
                {call.error}
              </p>
            )}

            <div className="grid gap-2 p-5 pt-2">
              {call.playbackBlocked && (
                <button
                  onClick={call.resumePlayback}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-due px-6 py-3 font-display text-lg font-bold text-status-on"
                >
                  <Volume2 className="size-5" aria-hidden /> {copy.play}
                </button>
              )}
              {idle ? (
                <button
                  onClick={begin}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 font-display text-xl font-bold text-primary-foreground"
                >
                  <PhoneCall className="size-6" aria-hidden /> {copy.retry}
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => call.setMuted(!call.muted)}
                    disabled={call.status !== "connected"}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-card px-4 py-4 font-display text-lg font-semibold text-foreground hover:border-primary disabled:opacity-50"
                  >
                    {call.muted ? (
                      <Mic className="size-5" aria-hidden />
                    ) : (
                      <MicOff className="size-5" aria-hidden />
                    )}
                    {call.muted ? copy.unmute : copy.mute}
                  </button>
                  <button
                    onClick={end}
                    disabled={call.status === "stopping"}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-missed px-4 py-4 font-display text-lg font-bold text-status-on disabled:opacity-60"
                  >
                    <PhoneOff className="size-5" aria-hidden /> {copy.end}
                  </button>
                </div>
              )}
              <p className="text-center text-sm text-muted-foreground">{copy.note}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
