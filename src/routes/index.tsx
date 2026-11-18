import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppHeader, type Mode } from "@/components/nalam/AppHeader";
import { ParentMode } from "@/components/nalam/ParentMode";
import { CaregiverMode } from "@/components/nalam/CaregiverMode";
import { ReminderOverlay } from "@/components/nalam/ReminderOverlay";
import { useNalamStore, usePreference } from "@/hooks/use-nalam-store";
import { useReminderClock } from "@/hooks/use-reminders";
import {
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
        <ParentMode state={state} getState={getState} setState={setState} lang={lang} now={now} />
      ) : (
        <CaregiverMode state={state} setState={setState} onReset={reset} onTestReminder={setPreviewSlot} now={now} />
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
