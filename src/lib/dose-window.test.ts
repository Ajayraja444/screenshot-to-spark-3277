import { describe, expect, it } from "vitest";
import { autoMarkMissed, buildPushSync, createSeed, setMissAfter } from "./nalam";
import { duePushes, type PushDeviceState } from "./push-schedule";

const at = (h: number, m: number) => new Date(2026, 10, 17, h, m);

describe("Take each dose within its time window (default 2 hours)", () => {
  it("afternoon Dolo (1:30 PM) stays due at 3:29 PM and is auto-marked missed at 3:30 PM", () => {
    const s = createSeed(at(13, 15));
    expect(s.missAfterMin).toBe(120);
    expect(autoMarkMissed(s, at(15, 29))).toBe(s);
    const after = autoMarkMissed(s, at(15, 30));
    expect(after.pills.find((p) => p.name === "Dolo")?.status).toBe("missed");
    expect(after.pills.find((p) => p.name === "Amlodipine")?.status).toBe("due");
    expect(after.log[0]?.text).toBe(
      "Auto-marked Missed: Afternoon Blue Strip — not taken by 3:30 PM",
    );
  });

  it("with a 1-hour window Dolo is missed at 2:30 PM", () => {
    const s = setMissAfter(createSeed(at(13, 15)), 60, at(13, 15));
    expect(autoMarkMissed(s, at(14, 29)).pills.find((p) => p.name === "Dolo")?.status).toBe("due");
    expect(autoMarkMissed(s, at(14, 30)).pills.find((p) => p.name === "Dolo")?.status).toBe(
      "missed",
    );
  });

  it("a dose already taken is never marked missed", () => {
    const s = autoMarkMissed(createSeed(at(13, 15)), at(23, 59));
    expect(s.pills.find((p) => p.name === "Metformin")?.status).toBe("taken");
  });
});

function device(over: Partial<PushDeviceState> = {}): PushDeviceState {
  const sync = buildPushSync(createSeed(at(9, 0)), "en");
  return {
    timezone: "Asia/Kolkata",
    plan: sync.plan,
    missAfterMin: 120,
    doneDay: null,
    doneSlots: [],
    sentDay: null,
    sentKeys: [],
    ...over,
  };
}

// 08:00 UTC = 1:30 PM in India
const utc = (h: number, m: number) => new Date(Date.UTC(2026, 10, 17, h, m));

describe("Phone alarms when the app is closed", () => {
  it("rings the afternoon alarm at 1:30 PM India time, not before", () => {
    expect(duePushes(device(), utc(7, 59))).toEqual([]);
    const due = duePushes(device(), utc(8, 0));
    expect(due.map((d) => [d.slot, d.kind])).toEqual([["afternoon", "alarm"]]);
    expect(due[0]?.title).toBe("💊 Afternoon medicine time");
  });

  it("does not ring twice for the same time", () => {
    const d = device({ sentDay: "2026-11-17", sentKeys: ["afternoon@13:30:alarm"] });
    expect(duePushes(d, utc(8, 5))).toEqual([]);
  });

  it("nudges halfway through the 2-hour window (2:30 PM) if still not taken", () => {
    const due = duePushes(device(), utc(9, 0));
    expect(due.map((d) => [d.slot, d.kind])).toEqual([["afternoon", "nudge"]]);
    expect(due[0]?.body).toBe("Please take it before 3:30 PM, or it will be marked missed.");
  });

  it("stays quiet once that part of the day is done today, but rings again tomorrow", () => {
    expect(
      duePushes(device({ doneDay: "2026-11-17", doneSlots: ["afternoon"] }), utc(8, 0)),
    ).toEqual([]);
    expect(
      duePushes(device({ doneDay: "2026-11-16", doneSlots: ["afternoon"] }), utc(8, 0)),
    ).toHaveLength(1);
  });

  it("the morning slot is reported done because Metformin was taken", () => {
    expect(buildPushSync(createSeed(at(13, 15)), "en").doneSlots).toEqual(["morning"]);
  });
});

import { buildVoiceContext } from "./nalam";

describe("Live voice talk context", () => {
  it("tells the voice helper today's medicines with strip, meal, status and take window", () => {
    const text = buildVoiceContext(createSeed(at(13, 15)), at(13, 15));
    expect(text).toContain("Afternoon (take 1:30 PM – 3:30 PM):");
    expect(text).toContain("- Dolo 650mg, Blue Strip, Fever & Pain Tablet, after lunch — Due Now");
    expect(text).toContain("Running low: Dolo (4 left).");
    expect(text.length).toBeLessThanOrEqual(2000);
  });
});
