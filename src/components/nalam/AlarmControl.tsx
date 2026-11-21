import { useState } from "react";
import { BellOff, BellRing, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { buildPushSync, type Lang, type NalamState } from "@/lib/nalam";
import type { AlarmStatus, Alarms } from "@/hooks/use-push";

const HELP: Partial<Record<AlarmStatus, string>> = {
  "in-frame":
    "Open Nalam Voice in its own browser tab (or the published app) to turn on phone alarms.",
  "needs-install":
    "On iPhone: tap Share → “Add to Home Screen”, open Nalam Voice from the new icon, then turn alarms on here.",
  denied:
    "Notifications are blocked for this site. Allow them in the browser's site settings, then try again.",
  unsupported:
    "This browser can't ring when the app is closed. Use “Add to phone calendar” instead.",
};

/** Turn lock-screen alarms on/off, and send a test alarm. */
export function AlarmControl({
  state,
  lang,
  alarms,
  compact = false,
}: {
  state: NalamState;
  lang: Lang;
  alarms: Alarms;
  compact?: boolean;
}) {
  const [testing, setTesting] = useState(false);
  const { status } = alarms;

  const turnOn = async () => {
    try {
      const s = await alarms.enable(buildPushSync(state, lang), lang);
      if (s === "on")
        toast.success("Phone alarms are on", {
          description: "They ring at each medicine time, even when the app is closed.",
        });
      else if (s === "denied")
        toast.error("Notifications are blocked", { description: HELP.denied });
      else if (HELP[s]) toast(HELP[s]);
    } catch {
      toast.error("Couldn't turn on alarms — please try again.");
    }
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      await alarms.test();
      toast.success("Test alarm sent", {
        description: "It should appear on this phone within a few seconds.",
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't send the test alarm.");
    } finally {
      setTesting(false);
    }
  };

  if (status === "checking")
    return <div className="h-12 animate-pulse rounded-full bg-muted" aria-busy />;

  if (status === "on") {
    return (
      <div className="space-y-2">
        <p className="flex items-center gap-2 rounded-2xl bg-taken-soft px-4 py-3 font-display text-base font-semibold text-taken-ink">
          <BellRing className="size-5 shrink-0" aria-hidden /> Phone alarms are on — even when the
          app is closed
        </p>
        {!compact && (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => void sendTest()}
              disabled={testing}
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-primary/40 px-4 py-2.5 font-display text-base font-semibold text-primary hover:border-primary disabled:opacity-60"
            >
              {testing ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}{" "}
              Test alarm
            </button>
            <button
              onClick={() => void alarms.disable()}
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border px-4 py-2.5 font-display text-base font-semibold text-muted-foreground hover:border-missed hover:text-missed-ink"
            >
              <BellOff className="size-4" aria-hidden /> Turn off
            </button>
          </div>
        )}
      </div>
    );
  }

  const help = HELP[status];
  const canTry = status === "off" || status === "busy" || status === "denied";
  return (
    <div className="space-y-2">
      {canTry && (
        <button
          onClick={() => void turnOn()}
          disabled={status === "busy"}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 font-display text-lg font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary-deep disabled:opacity-70",
          )}
        >
          {status === "busy" ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <BellRing className="size-5" aria-hidden />
          )}
          {status === "busy" ? "Setting up…" : "Turn on phone alarms"}
        </button>
      )}
      {help && <p className="rounded-2xl bg-sun-soft px-4 py-3 text-base text-due-ink">{help}</p>}
    </div>
  );
}
