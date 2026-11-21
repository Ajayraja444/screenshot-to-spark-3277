import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const slotPlan = z.object({
  time: z.string().regex(/^\d{2}:\d{2}$/),
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(600),
  nudgeTitle: z.string().min(1).max(120),
  nudgeBody: z.string().min(1).max(300),
  until: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

const endpointSchema = z
  .string()
  .url()
  .max(1000)
  .refine((u) => u.startsWith("https://"), "Endpoint must be https");

const deviceSchema = z.object({
  subscription: z.object({
    endpoint: endpointSchema,
    keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
  }),
  timezone: z.string().min(1).max(64),
  lang: z.enum(["en", "ta", "hi"]),
  plan: z.object({
    morning: slotPlan.optional(),
    afternoon: slotPlan.optional(),
    night: slotPlan.optional(),
  }),
  doneDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  doneSlots: z.array(z.enum(["morning", "afternoon", "night"])).max(3),
  missAfterMin: z.number().int().min(15).max(720),
});

/** Public key the browser needs to subscribe this phone to alarms. */
export const getAlarmKey = createServerFn({ method: "GET" }).handler(async () => {
  const { vapidKeys } = await import("./push.server");
  return { publicKey: (await vapidKeys()).publicKey };
});

/** Save (or refresh) this phone's alarm schedule. The endpoint itself is the phone's private address. */
export const saveAlarmDevice = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => deviceSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("push_devices").upsert(
      {
        endpoint: data.subscription.endpoint,
        p256dh: data.subscription.keys.p256dh,
        auth: data.subscription.keys.auth,
        timezone: data.timezone,
        lang: data.lang,
        plan: data.plan,
        done_day: data.doneDay,
        done_slots: data.doneSlots,
        miss_after_min: data.missAfterMin,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" },
    );
    if (error) {
      console.error("saveAlarmDevice failed", error);
      throw new Error("Couldn't save the alarm schedule — please try again.");
    }
    return { ok: true };
  });

export const removeAlarmDevice = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ endpoint: endpointSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("push_devices").delete().eq("endpoint", data.endpoint);
    return { ok: true };
  });

/** Rings this phone right now so the family can check alarms really arrive. */
export const sendTestAlarm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ endpoint: endpointSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("push_devices")
      .select("endpoint, p256dh, auth, lang")
      .eq("endpoint", data.endpoint)
      .maybeSingle();
    if (!row) throw new Error("This phone isn't set up for alarms yet.");
    const { sendAlarm } = await import("./push.server");
    const body =
      row.lang === "ta"
        ? "Test alarm vandhuduchu! Maathirai time-la idhe maadhiri varum."
        : row.lang === "hi"
          ? "Test alarm aa gaya! Dawai ke samay aise hi aayega."
          : "Test alarm received! Medicine reminders will arrive just like this.";
    const status = await sendAlarm(
      row,
      { title: "💊 Nalam Voice test alarm", body, tag: "nalam-test", url: "/" },
      300,
    );
    if (status === 404 || status === 410) {
      await supabaseAdmin.from("push_devices").delete().eq("endpoint", row.endpoint);
      throw new Error("This phone stopped accepting alarms — please turn them on again.");
    }
    if (status >= 400)
      throw new Error(`The phone's notification service refused the alarm (${status}).`);
    return { ok: true };
  });
