import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { duePushes, localClock, type PushDeviceState } from "@/lib/push-schedule";

export const Route = createFileRoute("/api/public/jobs/push-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendAlarm } = await import("@/lib/push.server");
        const now = new Date();

        const { data: devices, error } = await supabaseAdmin
          .from("push_devices")
          .select(
            "id, endpoint, p256dh, auth, timezone, plan, miss_after_min, done_day, done_slots, sent_day, sent_keys",
          )
          .limit(1000);
        if (error) {
          console.error("push-reminders: load failed", error);
          return Response.json({ ok: false }, { status: 500 });
        }

        let sent = 0;
        await Promise.allSettled(
          (devices ?? []).map(async (d) => {
            const state: PushDeviceState = {
              timezone: d.timezone,
              plan: (d.plan ?? {}) as PushDeviceState["plan"],
              missAfterMin: d.miss_after_min,
              doneDay: d.done_day,
              doneSlots: d.done_slots ?? [],
              sentDay: d.sent_day,
              sentKeys: d.sent_keys ?? [],
            };
            const due = duePushes(state, now);
            if (!due.length) return;
            const { day } = localClock(now, d.timezone);
            const keys = state.sentDay === day ? [...state.sentKeys] : [];
            for (const p of due) {
              const status = await sendAlarm(d, {
                title: p.title,
                body: p.body,
                tag: `nalam-${p.slot}`,
                url: `/?remind=${p.slot}`,
              });
              if (status === 404 || status === 410) {
                await supabaseAdmin.from("push_devices").delete().eq("id", d.id);
                return;
              }
              if (status < 400) {
                keys.push(p.key);
                sent++;
              }
            }
            await supabaseAdmin
              .from("push_devices")
              .update({ sent_day: day, sent_keys: keys })
              .eq("id", d.id);
          }),
        );
        return Response.json({ ok: true, devices: devices?.length ?? 0, sent });
      },
    },
  },
});
