import type { TimeSlot } from "./nalam";

/** One part of the day as the server sees it: when to ring and what to say. */
export interface PushSlotPlan {
  /** "HH:mm" in the phone's own time zone. */
  time: string;
  title: string;
  body: string;
  /** Second, gentler alarm halfway through the time window if the dose is still not taken. */
  nudgeTitle: string;
  nudgeBody: string;
  /** Last day (yyyy-MM-dd) of the course, when every medicine in this part of the day has one. */
  until?: string | undefined;
}

export interface PushDeviceState {
  timezone: string;
  plan: Partial<Record<TimeSlot, PushSlotPlan>>;
  missAfterMin: number;
  doneDay: string | null;
  doneSlots: string[];
  sentDay: string | null;
  sentKeys: string[];
}

export interface DuePush {
  key: string;
  slot: TimeSlot;
  kind: "alarm" | "nudge";
  title: string;
  body: string;
}

const PUSH_SLOTS: TimeSlot[] = ["morning", "afternoon", "night"];

/** How late an alarm may still go out (covers a skipped scheduler run). */
export const PUSH_CATCHUP_MIN = 10;

export function localClock(now: Date, timeZone: string): { day: string; minutes: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
  } catch {
    return localClock(now, "Asia/Kolkata");
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return {
    day: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function toMinutes(hhmm: string): number | undefined {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return undefined;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Which alarms should go out to this phone right now.
 * - Alarm at the reminder time (up to PUSH_CATCHUP_MIN late).
 * - Nudge halfway through the take-window, only if that part of the day still isn't done.
 * Each is sent once per day per time (keys include the time, so changing a time re-arms it).
 */
export function duePushes(d: PushDeviceState, now: Date): DuePush[] {
  const { day, minutes } = localClock(now, d.timezone);
  const sent = d.sentDay === day ? new Set(d.sentKeys) : new Set<string>();
  const done = d.doneDay === day ? new Set(d.doneSlots) : new Set<string>();
  const out: DuePush[] = [];
  for (const slot of PUSH_SLOTS) {
    const p = d.plan[slot];
    if (!p || done.has(slot)) continue;
    if (p.until && day > p.until) continue;
    const at = toMinutes(p.time);
    if (at === undefined) continue;
    const alarmKey = `${slot}@${p.time}:alarm`;
    if (minutes >= at && minutes < at + PUSH_CATCHUP_MIN && !sent.has(alarmKey)) {
      out.push({ key: alarmKey, slot, kind: "alarm", title: p.title, body: p.body });
      continue;
    }
    if (d.missAfterMin < 30) continue;
    const nudgeAt = at + Math.floor(d.missAfterMin / 2);
    const nudgeKey = `${slot}@${p.time}:nudge`;
    if (
      nudgeAt < 1440 &&
      minutes >= nudgeAt &&
      minutes < nudgeAt + PUSH_CATCHUP_MIN &&
      !sent.has(nudgeKey)
    ) {
      out.push({ key: nudgeKey, slot, kind: "nudge", title: p.nudgeTitle, body: p.nudgeBody });
    }
  }
  return out;
}
