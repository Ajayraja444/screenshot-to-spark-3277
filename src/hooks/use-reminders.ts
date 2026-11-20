import { useEffect, useState } from "react";
import { slotNeedingReminder, type NalamState, type TimeSlot } from "@/lib/nalam";

/** Checks every 20 seconds whether a part-of-day reminder is due. Browser-only. */
export function useReminderClock(state: NalamState | null) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    const onVis = () => setNow(new Date());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  const slot: TimeSlot | undefined = state ? slotNeedingReminder(state, now) : undefined;
  return { slot, now };
}

export type AlertPermission = "unsupported" | "default" | "granted" | "denied";

export function useNotificationPermission() {
  const [perm, setPerm] = useState<AlertPermission>("unsupported");
  useEffect(() => {
    if ("Notification" in window) setPerm(Notification.permission as AlertPermission);
  }, []);
  const request = async () => {
    if (!("Notification" in window)) return "unsupported" as const;
    const p = (await Notification.requestPermission()) as AlertPermission;
    setPerm(p);
    return p;
  };
  return { perm, request };
}

export function showSystemNotification(title: string, body: string, tag = "nalam-reminder") {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const n = new Notification(title, { body, tag, requireInteraction: true });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    /* some mobile browsers only allow notifications from a service worker */
  }
}
