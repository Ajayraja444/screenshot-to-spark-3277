import { useCallback, useEffect, useRef, useState } from "react";
import {
  getAlarmKey,
  removeAlarmDevice,
  saveAlarmDevice,
  sendTestAlarm,
} from "@/lib/push.functions";
import type { Lang, PushSync } from "@/lib/nalam";

export type AlarmStatus =
  "checking" | "unsupported" | "needs-install" | "in-frame" | "off" | "on" | "denied" | "busy";

const SW_URL = "/push-sw.js";
const FLAG = "nalam-voice:alarms";

function keyBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIOS() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function subJson(sub: PushSubscription) {
  const j = sub.toJSON();
  return {
    endpoint: sub.endpoint,
    keys: { p256dh: j.keys?.["p256dh"] ?? "", auth: j.keys?.["auth"] ?? "" },
  };
}

function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

async function subscribeSilently(create: boolean): Promise<PushSubscription | null> {
  try {
    const reg = create
      ? await navigator.serviceWorker.register(SW_URL, { scope: "/" })
      : await navigator.serviceWorker.getRegistration("/");
    if (!reg) return null;
    const existing = await reg.pushManager.getSubscription();
    if (existing || !create) return existing;
    await navigator.serviceWorker.ready;
    const { publicKey } = await getAlarmKey();
    return await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey),
    });
  } catch {
    return null;
  }
}

/** Lock-screen alarms that ring even when Nalam Voice is closed. Browser-only. */
export function useAlarms() {
  const [status, setStatus] = useState<AlarmStatus>("checking");
  const subRef = useRef<PushSubscription | null>(null);
  const lastSent = useRef("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const hasPush =
        "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!hasPush) return setStatus(isIOS() && !isStandalone() ? "needs-install" : "unsupported");
      if (window.top !== window.self) return setStatus("in-frame");
      if (Notification.permission === "denied") return setStatus("denied");
      const wanted = window.localStorage.getItem(FLAG) === "on";
      let sub = await subscribeSilently(false);
      // The browser sometimes drops a subscription; alarms were wanted and allowed, so quietly renew it.
      if (!sub && wanted && Notification.permission === "granted")
        sub = await subscribeSilently(true);
      if (cancelled) return;
      if (sub && wanted) {
        subRef.current = sub;
        setStatus("on");
      } else setStatus("off");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const push = useCallback(async (sync: PushSync, lang: Lang) => {
    const sub = subRef.current;
    if (!sub) return;
    const payload = { subscription: subJson(sub), timezone: timeZone(), lang, ...sync };
    const json = JSON.stringify(payload);
    if (json === lastSent.current) return;
    lastSent.current = json;
    await saveAlarmDevice({ data: payload });
  }, []);

  /** Keep the server's copy of today's schedule fresh (debounced). */
  const sync = useCallback(
    (data: PushSync, lang: Lang) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        push(data, lang).catch(() => {
          lastSent.current = "";
        });
      }, 1500);
    },
    [push],
  );

  const enable = useCallback(
    async (data: PushSync, lang: Lang): Promise<AlarmStatus> => {
      if (status === "needs-install" || status === "unsupported" || status === "in-frame")
        return status;
      setStatus("busy");
      try {
        const perm =
          Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();
        if (perm !== "granted") {
          const s = perm === "denied" ? "denied" : "off";
          setStatus(s);
          return s;
        }
        const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
        await navigator.serviceWorker.ready;
        const { publicKey } = await getAlarmKey();
        let sub = await reg.pushManager.getSubscription();
        if (!sub)
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyBytes(publicKey),
          });
        subRef.current = sub;
        lastSent.current = "";
        await push(data, lang);
        window.localStorage.setItem(FLAG, "on");
        setStatus("on");
        return "on";
      } catch (e) {
        console.error("Enabling alarms failed", e);
        setStatus("off");
        throw e;
      }
    },
    [status, push],
  );

  const disable = useCallback(async () => {
    const sub = subRef.current;
    setStatus("busy");
    window.localStorage.removeItem(FLAG);
    subRef.current = null;
    if (sub) {
      await removeAlarmDevice({ data: { endpoint: sub.endpoint } }).catch(() => undefined);
      await sub.unsubscribe().catch(() => undefined);
    }
    setStatus("off");
  }, []);

  const test = useCallback(async () => {
    const sub = subRef.current;
    if (!sub) throw new Error("Turn on alarms first.");
    await sendTestAlarm({ data: { endpoint: sub.endpoint } });
  }, []);

  return { status, enable, disable, sync, test };
}

export type Alarms = ReturnType<typeof useAlarms>;
