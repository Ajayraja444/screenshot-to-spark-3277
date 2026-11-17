import { createFileRoute } from "@tanstack/react-router";
import { AppHeader, type Mode } from "@/components/nalam/AppHeader";
import { ParentMode } from "@/components/nalam/ParentMode";
import { CaregiverMode } from "@/components/nalam/CaregiverMode";
import { useNalamStore, usePreference } from "@/hooks/use-nalam-store";
import type { Lang } from "@/lib/nalam";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nalam Voice — Talking medicine helper for parents" },
      {
        name: "description",
        content:
          "A calm voice assistant that tells senior parents which pill to take, and keeps family caregivers updated. English, Tanglish and Hinglish.",
      },
      { property: "og:title", content: "Nalam Voice — Talking medicine helper for parents" },
      {
        property: "og:description",
        content: "Tap, speak, and know which tablet to take. Family gets a live peace-of-mind log.",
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

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 px-4">
      <AppHeader mode={mode} onMode={setMode} lang={lang} onLang={setLang} />
      {!state ? (
        <div className="flex flex-1 flex-col gap-4 pb-5" aria-busy>
          <div className="h-48 animate-pulse rounded-3xl bg-muted" />
          <div className="min-h-[42dvh] flex-1 animate-pulse rounded-[2.5rem] bg-primary-soft" />
        </div>
      ) : mode === "parent" ? (
        <ParentMode state={state} getState={getState} setState={setState} lang={lang} />
      ) : (
        <CaregiverMode state={state} setState={setState} onReset={reset} />
      )}
    </div>
  );
}
