import { buildPushPayload, type PushSubscription } from "@block65/webcrypto-web-push";
import { p256 } from "@noble/curves/nist.js";

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

let cached: { publicKey: string; privateKey: string } | undefined;

/** The app's notification signing keys, derived from the VAPID_SEED secret (never stored in code). */
export async function vapidKeys() {
  if (cached) return cached;
  const seed = process.env["VAPID_SEED"];
  if (!seed) throw new Error("VAPID_SEED is not configured");
  const d = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`nalam-vapid:${seed}`)),
  );
  const pub = p256.getPublicKey(d, false);
  cached = { publicKey: b64url(pub), privateKey: b64url(d) };
  return cached;
}

export interface StoredDevice {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface AlarmMessage {
  title: string;
  body: string;
  tag: string;
  url: string;
}

/** Sends one lock-screen alarm. Returns the push service's HTTP status (404/410 = phone unsubscribed). */
export async function sendAlarm(
  device: StoredDevice,
  msg: AlarmMessage,
  ttlSeconds = 30 * 60,
): Promise<number> {
  const keys = await vapidKeys();
  const subscription: PushSubscription = {
    endpoint: device.endpoint,
    expirationTime: null,
    keys: { p256dh: device.p256dh, auth: device.auth },
  };
  const payload = await buildPushPayload(
    {
      data: JSON.stringify(msg),
      options: {
        ttl: ttlSeconds,
        urgency: "high",
        topic: msg.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32),
      },
    },
    subscription,
    {
      subject: "mailto:alerts@nalamvoice.app",
      publicKey: keys.publicKey,
      privateKey: keys.privateKey,
    },
  );
  const res = await fetch(device.endpoint, payload);
  if (!res.ok)
    console.error(`Push send failed [${res.status}]: ${await res.text().catch(() => "")}`);
  return res.status;
}
