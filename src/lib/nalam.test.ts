import { describe, expect, it } from "vitest";
import {
  createSeed,
  markFromCaregiver,
  nextDuePill,
  parsePrescription,
  respondToUtterance,
} from "./nalam";

const lunchtime = new Date(2026, 10, 17, 13, 15);

function seed() {
  return createSeed(lunchtime);
}

describe("Nalam Voice rules", () => {
  it("preloads Metformin taken, Dolo due now, Amlodipine upcoming", () => {
    const s = seed();
    expect(s.pills.map((p) => [p.name, p.dose, p.slot, p.status])).toEqual([
      ["Metformin", "500mg", "morning", "taken"],
      ["Dolo", "650mg", "afternoon", "due"],
      ["Amlodipine", "5mg", "night", "upcoming"],
    ]);
  });

  it("'I took my afternoon tablet' marks Dolo taken, logs it and advances to Amlodipine", () => {
    const { state, reply } = respondToUtterance(seed(), "I took my afternoon tablet", "en", lunchtime);
    expect(state.pills.find((p) => p.name === "Dolo")?.status).toBe("taken");
    expect(nextDuePill(state.pills)?.name).toBe("Amlodipine");
    expect(state.log[0]?.text).toBe("Parent confirmed: Afternoon Blue Strip Taken via Voice");
    expect(reply).toContain("Wonderful! I have marked your afternoon Blue Strip tablet as taken");
  });

  it("understands 'Saapten' (Tanglish) and 'Le liya' (Hinglish) as taken", () => {
    const ta = respondToUtterance(seed(), "Saapten", "ta", lunchtime);
    expect(ta.state.pills.find((p) => p.name === "Dolo")?.status).toBe("taken");
    const hi = respondToUtterance(seed(), "Maine goli le liya", "hi", lunchtime);
    expect(hi.state.pills.find((p) => p.name === "Dolo")?.status).toBe("taken");
  });

  it("does not mark a pill twice — warns instead", () => {
    const { state, reply } = respondToUtterance(seed(), "I took my morning tablet", "en", lunchtime);
    expect(state.pills.map((p) => p.status)).toEqual(["taken", "due", "upcoming"]);
    expect(reply).toContain("No need to take it again");
  });

  it("'What pill do I take now?' names meal time, strip and medicine without changing status", () => {
    const { state, reply } = respondToUtterance(seed(), "What pill do I take now?", "en", lunchtime);
    expect(reply).toContain("After Lunch");
    expect(reply).toContain("Blue Strip");
    expect(reply).toContain("Dolo 650mg");
    expect(state.pills.map((p) => p.status)).toEqual(["taken", "due", "upcoming"]);
  });

  it("explains Dolo in plain words", () => {
    const { reply } = respondToUtterance(seed(), "What is this Dolo pill for?", "en", lunchtime);
    expect(reply).toContain("fever and pain tablet");
  });

  it("caregiver can mark a pill missed and the next one becomes due", () => {
    const s = seed();
    const dolo = s.pills.find((p) => p.name === "Dolo")!;
    const next = markFromCaregiver(s, dolo.id, "missed", lunchtime);
    expect(next.pills.find((p) => p.name === "Dolo")?.status).toBe("missed");
    expect(nextDuePill(next.pills)?.name).toBe("Amlodipine");
  });

  it("turns doctor's instructions into a morning/afternoon/night schedule", () => {
    const pills = parsePrescription(
      "Metformin 500mg morning after breakfast, Dolo 650mg afternoon after lunch, Amlodipine 5mg night after dinner",
    );
    expect(pills.map((p) => [p.name, p.dose, p.slot, p.meal])).toEqual([
      ["Metformin", "500mg", "morning", "after"],
      ["Dolo", "650mg", "afternoon", "after"],
      ["Amlodipine", "5mg", "night", "after"],
    ]);
    expect(pills.map((p) => p.status)).toEqual(["due", "upcoming", "upcoming"]);
  });
});

import {
  addMedicines,
  buildCalendarFile,
  confirmSlotTaken,
  hydrateState,
  pillsFromExtraction,
  rollOverDay,
  slotNeedingReminder,
  snoozeReminder,
  stockList,
  streakDays,
  weekSummary,
} from "./nalam";

const med = (o: Partial<import("./nalam").ExtractedMedicine>) => ({
  name: "Metformin",
  dose: "500mg",
  morning: false,
  afternoon: false,
  night: false,
  beforeFood: false,
  durationDays: null,
  quantity: null,
  instructions: null,
  ...o,
});

describe("Prescription scan → pill cards", () => {
  it("1-0-1 for 30 days makes a morning and a night card, 60 tablets, course ends on day 30", () => {
    const { pills, stock } = pillsFromExtraction([med({ morning: true, night: true, durationDays: 30 })], lunchtime);
    expect(pills.map((p) => p.slot)).toEqual(["morning", "night"]);
    expect(stock["metformin"]).toBe(60);
    expect(pills[0]?.endsOn).toBe("2026-12-16");
  });

  it("'10 tabs' quantity wins over duration and before-food is kept", () => {
    const { pills, stock } = pillsFromExtraction([med({ name: "dolo", afternoon: true, beforeFood: true, quantity: 10, durationDays: 5 })], lunchtime);
    expect(pills[0]?.name).toBe("Dolo");
    expect(pills[0]?.meal).toBe("before");
    expect(stock["dolo"]).toBe(10);
  });

  it("adding keeps existing medicines; replacing clears them", () => {
    const { pills, stock } = pillsFromExtraction([med({ name: "Telma", morning: true })], lunchtime);
    expect(addMedicines(seed(), pills, stock, lunchtime, "add").pills).toHaveLength(4);
    expect(addMedicines(seed(), pills, stock, lunchtime, "replace").pills.map((p) => p.name)).toEqual(["Telma"]);
  });

  it("a finished course drops off the next day", () => {
    const { pills } = pillsFromExtraction([med({ name: "Pantop", morning: true, durationDays: 1 })], lunchtime);
    const s = addMedicines(seed(), pills, {}, lunchtime, "add");
    const tomorrow = rollOverDay(s, new Date(2026, 10, 18, 8));
    expect(tomorrow.pills.some((p) => p.name === "Pantop")).toBe(false);
    expect(tomorrow.history[0]).toEqual({ day: "2026-11-17", taken: 1, total: 4 });
  });
});

describe("Reminders", () => {
  it("afternoon reminder fires at 1:30 PM, not before, and not 3+ hours later", () => {
    const s = seed();
    expect(slotNeedingReminder(s, new Date(2026, 10, 17, 13, 29))).toBeUndefined();
    expect(slotNeedingReminder(s, new Date(2026, 10, 17, 13, 30))).toBe("afternoon");
    expect(slotNeedingReminder(s, new Date(2026, 10, 17, 16, 31))).toBeUndefined();
  });

  it("snooze brings it back after 10 minutes", () => {
    const at = new Date(2026, 10, 17, 13, 30);
    const s = snoozeReminder(seed(), "afternoon", at);
    expect(slotNeedingReminder(s, new Date(2026, 10, 17, 13, 39))).toBeUndefined();
    expect(slotNeedingReminder(s, new Date(2026, 10, 17, 13, 40))).toBe("afternoon");
  });

  it("'I took them' marks the slot taken, logs it and uses one tablet from stock", () => {
    const s = confirmSlotTaken(seed(), "afternoon", new Date(2026, 10, 17, 13, 32));
    expect(s.pills.find((p) => p.name === "Dolo")?.status).toBe("taken");
    expect(s.stock["dolo"]).toBe(3);
    expect(s.log[0]?.text).toBe("Parent confirmed from reminder: Afternoon Blue Strip Taken");
    expect(slotNeedingReminder(s, new Date(2026, 10, 17, 13, 45))).toBeUndefined();
  });

  it("calendar file has a daily alarm per part of the day", () => {
    const ics = buildCalendarFile(seed(), lunchtime);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("DTSTART:20261117T133000");
    expect(ics).toContain("RRULE:FREQ=DAILY;UNTIL=20261119T235959");
  });
});

describe("Stock and weekly progress", () => {
  it("Dolo with 4 left is flagged for refill (5 or fewer)", () => {
    expect(stockList(seed()).find((x) => x.name === "Dolo")?.low).toBe(true);
    expect(stockList(seed()).find((x) => x.name === "Metformin")?.low).toBe(false);
  });

  it("un-ticking a taken pill puts the tablet back", () => {
    const s = seed();
    const met = s.pills.find((p) => p.name === "Metformin")!;
    expect(markFromCaregiver(s, met.id, "pending", lunchtime).stock["metformin"]).toBe(25);
  });

  it("streak counts full days back from yesterday and stops at a missed dose", () => {
    const week = weekSummary(seed(), lunchtime);
    expect(week).toHaveLength(7);
    expect(streakDays(week)).toBe(2); // yesterday 3/3, day before 3/3, then 2/3
  });

  it("old saved data without new fields still loads", () => {
    const old = { day: "2026-11-17", pills: seed().pills, log: [] };
    const s = hydrateState(old as never, lunchtime);
    expect(s.reminderTimes.afternoon).toBe("13:30");
    expect(s.history).toEqual([]);
  });
});
