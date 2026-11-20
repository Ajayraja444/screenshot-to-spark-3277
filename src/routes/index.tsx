import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppHeader, type Mode } from "@/components/nalam/AppHeader";
import { ParentMode } from "@/components/nalam/ParentMode";
import { CaregiverMode } from "@/components/nalam/CaregiverMode";
import { ReminderOverlay } from "@/components/nalam/ReminderOverlay";
import { useNalamStore, usePreference } from "@/hooks/use-nalam-store";
import { useReminderClock } from "@/hooks/use-reminders";
import { useAlarms } from "@/hooks/use-push";
import {
  SLOTS,
  autoMarkMissed,
  buildPushSync,
  confirmSlotTaken,
  dismissReminder,
  pendingInSlot,
  snoozeReminder,
  type Lang,
  type NalamState,
  type TimeSlot,
} from "@/lib/nalam";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nalam Voice — Talking medicine helper for parents" },
      {
        name: "description",
        content:
          "A calm voice assistant for senior parents: scan a prescription into pill cards, get spoken medicine-time reminders, and keep family updated. English, Tanglish and Hinglish.",
      },
      { property: "og:title", content: "Nalam Voice — Talking medicine helper for parents" },
      {
        property: "og:description",
        content: "Scan the doctor's slip, get spoken reminders, and know which tablet to take. Family gets a live peace-of-mind log.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MODES = ["parent", "caregiver"] as const;
const LANG_IDS = ["en", "ta", "hi"] as const;

function Index() {
  const [mode, setMode] = usePreference<Mode>("nalam-voice:mode", "parent", MODES);
  const [lang, setLang] = usePreference<Lang>("nalam-voice:lang", "en", LANG_IDS);
  const { state, setState, getState, reset } = useNalamStore();
  const { slot: dueSlot, now } = useReminderClock(state);
  const [previewSlot, setPreviewSlot] = useState<TimeSlot | null>(null);
  const activeSlot = previewSlot ?? dueSlot;
  const alarms = useAlarms();

  // Doses not taken within their time window become Missed automatically.
  useEffect(() => {
    const s = getState();
    if (!s) return;
    const next = autoMarkMissed(s, now);
    if (next !== s) setState(next);
  }, [now, state, getState, setState]);

  // Keep the phone's lock-screen alarm schedule in step with today's medicines.
  useEffect(() => {
    if (state && alarms.status === "on") alarms.sync(buildPushSync(state, lang), lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, lang, alarms.status]);

  // Tapping a lock-screen alarm opens the app on that reminder.
  useEffect(() => {
    const url = new URL(window.location.href);
    const slot = url.searchParams.get("remind") as TimeSlot | null;
    if (slot && SLOTS.includes(slot)) setPreviewSlot(slot);
    if (url.searchParams.has("remind")) {
      url.searchParams.delete("remind");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }, []);

  const current = () => getState() ?? state;
  const closeReminder = (fn: (s: NalamState, slot: TimeSlot, now: Date) => NalamState) => {
    const s = current();
    if (s && activeSlot) setState(fn(s, activeSlot, new Date()));
    setPreviewSlot(null);
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 px-4 sm:px-6 md:max-w-3xl lg:max-w-6xl lg:gap-6 lg:px-8">
      <AppHeader mode={mode} onMode={setMode} lang={lang} onLang={setLang} />
      {!state ? (
        <div className="flex flex-1 flex-col gap-4 pb-5" aria-busy>
          <div className="h-48 animate-pulse rounded-3xl bg-muted" />
          <div className="min-h-[42dvh] flex-1 animate-pulse rounded-[2.5rem] bg-primary-soft" />
        </div>
      ) : mode === "parent" ? (
        <ParentMode state={state} getState={getState} setState={setState} lang={lang} now={now} alarms={alarms} />
      ) : (
        <CaregiverMode
          state={state}
          setState={setState}
          onReset={reset}
          onTestReminder={setPreviewSlot}
          now={now}
          lang={lang}
          alarms={alarms}
        />
      )}
      {state && activeSlot && pendingInSlot(state, activeSlot).length > 0 && (
        <ReminderOverlay
          state={state}
          slot={activeSlot}
          lang={lang}
          onTaken={() => {
            closeReminder(confirmSlotTaken);
            toast.success("Marked as taken — family updated 💚");
          }}
          onSnooze={() => {
            closeReminder(snoozeReminder);
            toast("I'll remind you again in 10 minutes");
          }}
          onClose={() => closeReminder(dismissReminder)}
        />
      )}
    </div>
  );
}
