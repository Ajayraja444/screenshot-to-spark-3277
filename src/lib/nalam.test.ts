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
