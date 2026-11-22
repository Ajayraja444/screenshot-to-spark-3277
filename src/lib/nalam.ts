import { format } from "date-fns";
import type { PushSlotPlan } from "./push-schedule";

export type PillStatus = "taken" | "due" | "upcoming" | "missed";
export type TimeSlot = "morning" | "afternoon" | "night";
export type MealTiming = "before" | "after";
export type Lang = "en" | "ta" | "hi";
export type StripColor = "blue" | "pink" | "green" | "yellow" | "orange" | "silver";

export interface Pill {
  id: string;
  name: string;
  dose: string;
  slot: TimeSlot;
  meal: MealTiming;
  strip: StripColor;
  status: PillStatus;
  takenAt?: number | undefined;
  /** Last day (yyyy-MM-dd) of the course, when the doctor gave a duration. */
  endsOn?: string | undefined;
  /** Extra doctor instruction, e.g. "with warm water". */
  note?: string | undefined;
}

export interface LogEntry {
  id: string;
  at: number;
  text: string;
  via: "voice" | "manual" | "system" | "reminder";
}

export interface DaySummary {
  day: string;
  taken: number;
  total: number;
}

/** "HH:mm" 24-hour reminder time for each part of the day. */
export type ReminderTimes = Record<TimeSlot, string>;

export interface ReminderRecord {
  shownAt?: number | undefined;
  snoozeUntil?: number | undefined;
}

export interface NalamState {
  day: string;
  pills: Pill[];
  log: LogEntry[];
  /** Past days, newest first. */
  history: DaySummary[];
  reminderTimes: ReminderTimes;
  reminders: Partial<Record<TimeSlot, ReminderRecord>>;
  /** Tablets left at home, keyed by lower-case medicine name. */
  stock: Record<string, number>;
  /** Minutes after each reminder time a dose may still be taken; after that it is marked missed automatically. */
  missAfterMin: number;
}

export const DEFAULT_REMINDER_TIMES: ReminderTimes = { morning: "08:30", afternoon: "13:30", night: "20:30" };
export const SLOTS: TimeSlot[] = ["morning", "afternoon", "night"];
/** Default time to take a dose after its reminder: 2 hours. */
export const DEFAULT_MISS_AFTER_MIN = 120;
export const MISS_AFTER_CHOICES = [60, 120, 180, 240] as const;

export const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ta", label: "Tanglish" },
  { id: "hi", label: "Hinglish" },
];

const SLOT_ORDER: Record<TimeSlot, number> = { morning: 0, afternoon: 1, night: 2 };

export const SLOT_META: Record<
  TimeSlot,
  { icon: string; label: string; meal: string; ta: string; taMeal: string; hi: string; hiMeal: string }
> = {
  morning: { icon: "☀️", label: "Morning", meal: "Breakfast", ta: "kaalai", taMeal: "Tiffin", hi: "subah", hiMeal: "Nashte" },
  afternoon: { icon: "🍛", label: "Afternoon", meal: "Lunch", ta: "madhiyam", taMeal: "Lunch", hi: "dopahar", hiMeal: "Lunch" },
  night: { icon: "🌙", label: "Night", meal: "Dinner", ta: "raathiri", taMeal: "Dinner", hi: "raat", hiMeal: "Dinner" },
};

export const STRIP_LABEL: Record<StripColor, string> = {
  blue: "Blue Strip",
  pink: "Pink Strip",
  green: "Green Strip",
  yellow: "Yellow Strip",
  orange: "Orange Strip",
  silver: "Silver Strip",
};

const STRIP_CYCLE: StripColor[] = ["silver", "blue", "pink", "green", "yellow", "orange"];

export const STATUS_LABEL: Record<PillStatus, string> = {
  taken: "Taken",
  due: "Due Now",
  upcoming: "Upcoming",
  missed: "Missed",
};

interface MedInfo {
  match: RegExp;
  label: string;
  plain: Record<Lang, string>;
  purpose: Record<Lang, string>;
}

const MED_LIBRARY: MedInfo[] = [
  {
    match: /metformin|glycomet|gluconorm/i,
    label: "Sugar Tablet",
    plain: { en: "sugar tablet", ta: "sugar tablet", hi: "sugar ki goli" },
    purpose: {
      en: "Metformin is your sugar tablet. It gently keeps your blood sugar in a healthy range, so you feel steady and strong through the day. Take it after food so your stomach stays comfortable.",
      ta: "Metformin unga sugar tablet. Idhu unga blood sugar-a correct-a vechukum, neenga naal muzhukka energetic-a irupeenga. Saapaatukku apram podunga, vayiru comfortable-a irukum.",
      hi: "Metformin aapki sugar ki goli hai. Yeh khoon mein sugar ko theek rakhti hai, taaki aap din bhar taaza aur mazboot mehsoos karein. Khane ke baad lijiye, pet aaram se rahega.",
    },
  },
  {
    match: /dolo|paracetamol|crocin|calpol/i,
    label: "Fever & Pain Tablet",
    plain: { en: "fever and pain tablet", ta: "fever, pain tablet", hi: "bukhar aur dard ki goli" },
    purpose: {
      en: "Dolo is a simple fever and pain tablet. It brings down fever and eases body aches and headaches. It is gentle and very common — just take only what the doctor said.",
      ta: "Dolo oru simple fever, pain tablet. Kaichal kammi pannum, udambu vali, thalai vali-ku nalla relief kudukum. Romba common tablet — doctor sonna alavu mattum podunga.",
      hi: "Dolo bukhar aur dard ki ek simple goli hai. Yeh bukhar kam karti hai aur badan dard, sir dard mein aaram deti hai. Bahut aam goli hai — bas doctor ne jitni kahi utni hi lijiye.",
    },
  },
  {
    match: /amlodipine|amlong|stamlo|telmisartan|telma|losartan/i,
    label: "BP Tablet",
    plain: { en: "BP tablet", ta: "BP tablet", hi: "BP ki goli" },
    purpose: {
      en: "This is your BP tablet. It relaxes your blood vessels so your heart doesn't have to work so hard, and keeps your blood pressure calm. Taking it at the same time every day works best.",
      ta: "Idhu unga BP tablet. Ratha naalangala relax pannum, unga heart-ku stress kammi aagum, BP calm-a irukum. Dhinamum same time-la podradhu romba nalladhu.",
      hi: "Yeh aapki BP ki goli hai. Yeh nason ko aaram deti hai taaki dil ko zyada mehnat na karni pade, aur BP shaant rehta hai. Roz ek hi samay par lena sabse achha hai.",
    },
  },
  {
    match: /atorvastatin|atorva|rosuvastatin|rosuvas/i,
    label: "Cholesterol Tablet",
    plain: { en: "cholesterol tablet", ta: "cholesterol tablet", hi: "cholesterol ki goli" },
    purpose: {
      en: "This is your cholesterol tablet. It keeps the fat in your blood low, which protects your heart and keeps it healthy for years.",
      ta: "Idhu unga cholesterol tablet. Ratham-la kozhuppu kammi-a vechu, unga heart-a paadhukaakum.",
      hi: "Yeh aapki cholesterol ki goli hai. Yeh khoon mein charbi kam rakhti hai aur aapke dil ki hifazat karti hai.",
    },
  },
  {
    match: /thyroxine|thyronorm|eltroxin/i,
    label: "Thyroid Tablet",
    plain: { en: "thyroid tablet", ta: "thyroid tablet", hi: "thyroid ki goli" },
    purpose: {
      en: "This is your thyroid tablet. It helps your body keep its natural energy. It works best on an empty stomach, early in the morning.",
      ta: "Idhu unga thyroid tablet. Udambukku thevaiyaana energy-a kudukum. Kaalai-la verum vayitthula podradhu best.",
      hi: "Yeh aapki thyroid ki goli hai. Yeh shareer ki taakat bana kar rakhti hai. Subah khaali pet lena sabse achha hai.",
    },
  },
  {
    match: /ecosprin|aspirin/i,
    label: "Heart Care Tablet",
    plain: { en: "heart care tablet", ta: "heart tablet", hi: "dil ki goli" },
    purpose: {
      en: "This is your heart care tablet. It keeps your blood flowing smoothly so your heart stays safe.",
      ta: "Idhu unga heart tablet. Ratham smooth-a odum, heart safe-a irukum.",
      hi: "Yeh aapki dil ki goli hai. Yeh khoon ko aasaani se behne deti hai, taaki dil surakshit rahe.",
    },
  },
  {
    match: /pantoprazole|pantop|pan[- ]?d|omeprazole|omez|rabeprazole/i,
    label: "Gas & Acidity Tablet",
    plain: { en: "gas tablet", ta: "gas tablet", hi: "gas ki goli" },
    purpose: {
      en: "This is your gas and acidity tablet. It calms your stomach and stops burning or discomfort after food.",
      ta: "Idhu unga gas tablet. Vayiru erichal, gas problem-a kammi pannum.",
      hi: "Yeh aapki gas aur acidity ki goli hai. Yeh pet ki jalan aur bechaini ko shaant karti hai.",
    },
  },
  {
    match: /shelcal|calcium|vitamin ?d|uprise/i,
    label: "Bone Strength Tablet",
    plain: { en: "bone strength tablet", ta: "elumbu strength tablet", hi: "haddiyon ki goli" },
    purpose: {
      en: "This is your bone strength tablet. It keeps your bones and joints strong so you can walk comfortably.",
      ta: "Idhu unga elumbu strength tablet. Elumbu, moottu strong-a irukum, nadakka easy-a irukum.",
      hi: "Yeh aapki haddiyon ki goli hai. Yeh haddiyon aur jodon ko mazboot rakhti hai.",
    },
  },
];

export function findMedInfo(name: string): MedInfo | undefined {
  return MED_LIBRARY.find((m) => m.match.test(name));
}

export function plainLabel(name: string): string {
  return findMedInfo(name)?.label ?? "Tablet";
}

function plainFor(name: string, lang: Lang): string {
  return findMedInfo(name)?.plain[lang] ?? (lang === "hi" ? "dawai" : "tablet");
}

export function mealPhrase(p: Pick<Pill, "meal" | "slot">): string {
  return `${p.meal === "after" ? "After" : "Before"} ${SLOT_META[p.slot].meal}`;
}

function mealTa(p: Pill): string {
  const m = SLOT_META[p.slot].taMeal;
  return p.meal === "after" ? `${m} saapta apram` : `${m} saapadradhuku munnadi`;
}

function mealHi(p: Pill): string {
  const m = SLOT_META[p.slot].hiMeal;
  return p.meal === "after" ? `${m} ke baad` : `${m} se pehle`;
}

export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function dayKey(now: Date): string {
  return format(now, "yyyy-MM-dd");
}

export function formatTime(at: number): string {
  return format(at, "h:mm a");
}

/** Sort by time of day; the first not-yet-taken, not-missed pill is "due", the rest "upcoming". */
export function normalizeStatuses(pills: Pill[]): Pill[] {
  const sorted = pills
    .map((p, i) => ({ p, i }))
    .sort((a, b) => SLOT_ORDER[a.p.slot] - SLOT_ORDER[b.p.slot] || a.i - b.i)
    .map(({ p }) => p);
  let dueAssigned = false;
  return sorted.map((p) => {
    if (p.status === "taken" || p.status === "missed") return p;
    if (!dueAssigned) {
      dueAssigned = true;
      return { ...p, status: "due" };
    }
    return { ...p, status: "upcoming" };
  });
}

export function nextDuePill(pills: Pill[]): Pill | undefined {
  return pills.find((p) => p.status === "due");
}

export function markPill(
  pills: Pill[],
  id: string,
  status: "taken" | "missed" | "pending",
  now: Date,
): Pill[] {
  return normalizeStatuses(
    pills.map((p) => {
      if (p.id !== id) return p;
      if (status === "taken") return { ...p, status: "taken", takenAt: now.getTime() };
      if (status === "missed") return { ...p, status: "missed", takenAt: undefined };
      return { ...p, status: "upcoming", takenAt: undefined };
    }),
  );
}

export function createSeed(now: Date): NalamState {
  const morning = new Date(now);
  morning.setHours(8, 30, 0, 0);
  const takenAt = Math.min(morning.getTime(), now.getTime());
  const pills: Pill[] = [
    { id: makeId(), name: "Metformin", dose: "500mg", slot: "morning", meal: "after", strip: "silver", status: "taken", takenAt },
    { id: makeId(), name: "Dolo", dose: "650mg", slot: "afternoon", meal: "after", strip: "blue", status: "due", endsOn: dayKey(addDays(now, 2)) },
    { id: makeId(), name: "Amlodipine", dose: "5mg", slot: "night", meal: "after", strip: "pink", status: "upcoming" },
  ];
  // A believable past week so the progress chart isn't empty on first open.
  const pastTaken = [3, 3, 2, 3, 3, 3];
  return {
    day: dayKey(now),
    pills: normalizeStatuses(pills),
    log: [
      { id: makeId(), at: takenAt, text: "Parent confirmed: Morning Silver Strip Taken via Voice", via: "voice" },
    ],
    history: pastTaken.map((taken, i) => ({ day: dayKey(addDays(now, -(i + 1))), taken, total: 3 })),
    reminderTimes: { ...DEFAULT_REMINDER_TIMES },
    reminders: {},
    stock: { metformin: 24, dolo: 4, amlodipine: 18 },
    missAfterMin: DEFAULT_MISS_AFTER_MIN,
  };
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Fill in fields added in later versions so older saved data keeps working. */
export function hydrateState(raw: Partial<NalamState>, now: Date): NalamState {
  if (!raw || !Array.isArray(raw.pills) || typeof raw.day !== "string") return createSeed(now);
  return rollOverDay(
    {
      day: raw.day,
      pills: raw.pills,
      log: Array.isArray(raw.log) ? raw.log : [],
      history: Array.isArray(raw.history) ? raw.history : [],
      reminderTimes: { ...DEFAULT_REMINDER_TIMES, ...(raw.reminderTimes ?? {}) },
      reminders: raw.reminders ?? {},
      stock: raw.stock ?? {},
      missAfterMin:
        typeof raw.missAfterMin === "number" && raw.missAfterMin > 0 ? raw.missAfterMin : DEFAULT_MISS_AFTER_MIN,
    },
    now,
  );
}

/** A new calendar day keeps the schedule but resets every pill to pending. */
export function rollOverDay(state: NalamState, now: Date): NalamState {
  const today = dayKey(now);
  if (state.day === today) return state;
  const summary: DaySummary = {
    day: state.day,
    taken: state.pills.filter((p) => p.status === "taken").length,
    total: state.pills.length,
  };
  const finished = state.pills.filter((p) => p.endsOn && p.endsOn < today);
  const pills = state.pills
    .filter((p) => !p.endsOn || p.endsOn >= today)
    .map((p) => ({ ...p, status: "upcoming" as const, takenAt: undefined }));
  const log: LogEntry[] = [{ id: makeId(), at: now.getTime(), text: "New day started — all medicines reset", via: "system" }];
  if (finished.length)
    log.unshift({
      id: makeId(),
      at: now.getTime(),
      text: `Course finished: ${[...new Set(finished.map((p) => p.name))].join(", ")}`,
      via: "system",
    });
  return {
    ...state,
    day: today,
    pills: normalizeStatuses(pills),
    log,
    history: [summary, ...state.history.filter((h) => h.day !== state.day)].slice(0, 30),
    reminders: {},
  };
}

// ---------- Prescription parsing ----------

const SLOT_WORDS: Record<TimeSlot, RegExp> = {
  morning: /\b(morning|breakfast|tiffin|kaalai|kalai|subah|nashta|nashte)\b/i,
  afternoon: /\b(afternoon|lunch|noon|midday|madhiyam|mathiyam|dopahar|dopeher)\b/i,
  night: /\b(night|dinner|evening|bedtime|bed time|raathiri|rathiri|iravu|raat)\b/i,
};

function detectSlot(text: string): TimeSlot | undefined {
  return (Object.keys(SLOT_WORDS) as TimeSlot[]).find((s) => SLOT_WORDS[s].test(text));
}

export function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function parsePrescription(text: string): Pill[] {
  const segments = text
    .split(/[\n,;]+|\.\s+|\s+and\s+|\s+then\s+/i)
    .map((s) => s.trim().replace(/\.$/, ""))
    .filter(Boolean);
  const slotCycle: TimeSlot[] = ["morning", "afternoon", "night"];
  const pills: Pill[] = [];
  segments.forEach((seg, i) => {
    const doseMatch = seg.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu|units?)\b/i);
    const before = doseMatch ? seg.slice(0, doseMatch.index) : seg;
    const nameWords = before
      .replace(/\b(tab|tablet|tabs|cap|capsule|take|give|syrup|inj)\b\.?/gi, " ")
      .replace(SLOT_WORDS.morning, " ")
      .replace(SLOT_WORDS.afternoon, " ")
      .replace(SLOT_WORDS.night, " ")
      .replace(/\b(after|before|with|food|daily|once|twice|in|the|at|empty|stomach)\b/gi, " ")
      .replace(/[^a-zA-Z\s-]/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3);
    if (nameWords.length === 0) return;
    const stripMatch = seg.match(/\b(blue|pink|green|yellow|orange|silver|white)\b/i);
    const stripWord = stripMatch?.[1]?.toLowerCase();
    const strip: StripColor =
      stripWord && stripWord !== "white"
        ? (stripWord as StripColor)
        : stripWord === "white"
          ? "silver"
          : (STRIP_CYCLE[pills.length % STRIP_CYCLE.length] ?? "blue");
    pills.push({
      id: makeId(),
      name: titleCase(nameWords.join(" ")),
      dose: doseMatch ? `${doseMatch[1]}${(doseMatch[2] ?? "mg").toLowerCase()}` : "",
      slot: detectSlot(seg) ?? slotCycle[i % 3] ?? "morning",
      meal: /\bbefore\b|empty stomach/i.test(seg) ? "before" : "after",
      strip,
      status: "upcoming",
    });
  });
  return normalizeStatuses(pills);
}

// ---------- Conversation ----------

const TAKEN_WORDS =
  /\b(took|taken|have taken|had my|had the|finished|done|swallowed|saapten|saapiten|saapitten|sapten|saaptaen|saptachu|saapittachu|saapten|potten|pottachu|potachu|eduthuten|eduthutten|le liya|le li|le lia|le liyaa|kha liya|kha li|kha lia|kha liyaa|li hai|le chuka|le chuki)\b/i;
const NEXT_WORDS =
  /\b(now|next|which|ippo|ipo|eppo|edhu|enna tablet|enna maathirai|abhi|kaunsi|konsi|kaun si|kya lena|kya leni|dawai|davai|marundhu|maathirai|what (pill|tablet|medicine)|take)\b/i;

export type Intent =
  | { type: "taken"; slot?: TimeSlot | undefined; pill?: Pill | undefined }
  | { type: "explain"; name: string; info?: MedInfo | undefined }
  | { type: "next" }
  | { type: "unknown" };

function findMedInText(text: string, pills: Pill[]): { name: string; info?: MedInfo | undefined; pill?: Pill | undefined } | undefined {
  const lower = text.toLowerCase();
  const pill = pills.find((p) => {
    const first = p.name.toLowerCase().split(/\s+/)[0] ?? "";
    return first.length > 2 && lower.includes(first);
  });
  if (pill) return { name: pill.name, info: findMedInfo(pill.name), pill };
  const info = MED_LIBRARY.find((m) => m.match.test(text));
  if (info) {
    const word = text.match(info.match)?.[0] ?? "";
    return { name: titleCase(word), info };
  }
  return undefined;
}

export function detectIntent(text: string, pills: Pill[]): Intent {
  const med = findMedInText(text, pills);
  if (TAKEN_WORDS.test(text)) {
    return { type: "taken", slot: detectSlot(text), pill: med?.pill };
  }
  if (med) return { type: "explain", name: med.name, info: med.info };
  if (NEXT_WORDS.test(text) || /\?$/.test(text.trim())) return { type: "next" };
  return { type: "unknown" };
}

export function replyNext(p: Pill | undefined, lang: Lang): string {
  if (!p) return replyAllDone(lang);
  const s = SLOT_META[p.slot];
  const strip = STRIP_LABEL[p.strip];
  const med = `${p.name}${p.dose ? ` ${p.dose}` : ""}`;
  if (lang === "ta")
    return `Ippo unga ${s.ta} medicine time. ${mealTa(p)}, ${strip}-la irukura ${med} podunga. Idhu unga ${plainFor(p.name, lang)}.`;
  if (lang === "hi")
    return `Abhi aapki ${s.hi} ki dawai ka samay hai. ${mealHi(p)} ${strip} wali ${med} le lijiye. Yeh aapki ${plainFor(p.name, lang)} hai.`;
  return `It's time for your ${s.label.toLowerCase()} medicine. ${mealPhrase(p)}, please take the ${strip} — your ${plainFor(p.name, lang)}, ${med}.`;
}

export function replyAllDone(lang: Lang): string {
  if (lang === "ta") return "Innaiku ellaa tablet-um eduthuteenga. Super, nalla rest edunga!";
  if (lang === "hi") return "Aaj ki saari dawaiyan aapne le li hain. Bahut achha — aaram kijiye!";
  return "You've taken all your medicines for today. Well done — rest well!";
}

export function replyTaken(p: Pill, next: Pill | undefined, lang: Lang): string {
  const s = SLOT_META[p.slot];
  const strip = STRIP_LABEL[p.strip];
  if (lang === "ta") {
    const tail = next
      ? ` Adutha tablet ${STRIP_LABEL[next.strip]}, ${mealTa(next)}.`
      : " Innaiku ellaa tablet-um mudinjiduchu. Romba nalla!";
    return `Super! Unga ${s.ta} ${strip} tablet saapteenga nu mark panniten, family-kum update pannitten.${tail}`;
  }
  if (lang === "hi") {
    const tail = next
      ? ` Agli goli ${STRIP_LABEL[next.strip]} hai, ${mealHi(next).toLowerCase()}.`
      : " Aaj ki saari dawaiyan ho gayi. Shabaash!";
    return `Bahut badhiya! Maine aapki ${s.hi} wali ${strip} tablet ko liya hua mark kar diya hai aur family ko bata diya hai.${tail}`;
  }
  const tail = next
    ? ` Your next one is the ${STRIP_LABEL[next.strip]}, ${mealPhrase(next).toLowerCase()}.`
    : " That's all your medicines for today. Well done!";
  return `Wonderful! I have marked your ${s.label.toLowerCase()} ${strip} tablet as taken and updated your family.${tail}`;
}

export function replyAlreadyTaken(p: Pill, lang: Lang): string {
  const s = SLOT_META[p.slot];
  const strip = STRIP_LABEL[p.strip];
  const time = p.takenAt ? formatTime(p.takenAt) : "";
  if (lang === "ta")
    return `Unga ${s.ta} ${strip} tablet already ${time ? `${time}-ku ` : ""}eduthuteenga. Thirumba poda vendam.`;
  if (lang === "hi")
    return `Aapne ${s.hi} wali ${strip} tablet ${time ? `${time} baje ` : ""}pehle hi le li hai. Dobara mat lijiye.`;
  return `You already took your ${s.label.toLowerCase()} ${strip} tablet${time ? ` at ${time}` : ""}. No need to take it again.`;
}

export function replyExplain(name: string, info: MedInfo | undefined, lang: Lang): string {
  if (info) return info.purpose[lang];
  if (lang === "ta")
    return `${name} pathi enkitta details illa. Unga doctor kitta illa family kitta kelunga, avanga correct-a solluvaanga.`;
  if (lang === "hi")
    return `${name} ke baare mein mere paas abhi jaankari nahi hai. Apne doctor ya parivaar se poochiye, woh sahi batayenge.`;
  return `I don't have details about ${name} yet. Please ask your doctor or family — they'll tell you exactly what it's for.`;
}

export function replyFallback(lang: Lang): string {
  if (lang === "ta")
    return "Naan ungalukkaga irukken. 'Ippo enna maathirai podanum?' nu kelunga, illa 'Naan tablet saapten' nu sollunga.";
  if (lang === "hi")
    return "Main aapke saath hoon. Aap poochiye, 'Abhi kaunsi dawai leni hai?', ya boliye, 'Maine goli le li'.";
  return "I'm here for you. You can ask me, 'What pill do I take now?', or tell me, 'I took my tablet.'";
}

function resolveTakenTarget(intent: Extract<Intent, { type: "taken" }>, pills: Pill[]): Pill | undefined {
  if (intent.pill) return pills.find((p) => p.id === intent.pill!.id);
  if (intent.slot) {
    const inSlot = pills.filter((p) => p.slot === intent.slot);
    return inSlot.find((p) => p.status !== "taken") ?? inSlot[0];
  }
  return nextDuePill(pills);
}

function logEntry(text: string, via: LogEntry["via"], now: Date): LogEntry {
  return { id: makeId(), at: now.getTime(), text, via };
}

/** Pure conversation engine: what Nalam says back, and the updated day state. */
export function respondToUtterance(
  state: NalamState,
  text: string,
  lang: Lang,
  now: Date,
): { state: NalamState; reply: string } {
  const intent = detectIntent(text, state.pills);

  if (intent.type === "taken") {
    const target = resolveTakenTarget(intent, state.pills);
    if (!target) return { state, reply: replyAllDone(lang) };
    if (target.status === "taken") {
      return {
        state: {
          ...state,
          log: [logEntry(`Parent tried to repeat ${SLOT_META[target.slot].label} ${STRIP_LABEL[target.strip]} — reminded it was already taken`, "voice", now), ...state.log],
        },
        reply: replyAlreadyTaken(target, lang),
      };
    }
    const pills = markPill(state.pills, target.id, "taken", now);
    return {
      state: {
        ...commitPills(state, pills),
        log: [logEntry(`Parent confirmed: ${SLOT_META[target.slot].label} ${STRIP_LABEL[target.strip]} Taken via Voice`, "voice", now), ...state.log],
      },
      reply: replyTaken(target, nextDuePill(pills), lang),
    };
  }

  if (intent.type === "explain") {
    return {
      state: { ...state, log: [logEntry(`Parent asked what ${intent.name} is for`, "voice", now), ...state.log] },
      reply: replyExplain(intent.name, intent.info, lang),
    };
  }

  if (intent.type === "next") {
    return {
      state: { ...state, log: [logEntry("Parent asked which medicine to take now", "voice", now), ...state.log] },
      reply: replyNext(nextDuePill(state.pills), lang),
    };
  }

  return { state, reply: replyFallback(lang) };
}

export function markFromCaregiver(
  state: NalamState,
  id: string,
  status: "taken" | "missed" | "pending",
  now: Date,
): NalamState {
  const pill = state.pills.find((p) => p.id === id);
  if (!pill) return state;
  const what =
    status === "pending" ? "back to pending" : `as ${status === "taken" ? "Taken" : "Missed"}`;
  return {
    ...commitPills(state, markPill(state.pills, id, status, now)),
    log: [
      logEntry(`Caregiver marked ${SLOT_META[pill.slot].label} ${STRIP_LABEL[pill.strip]} (${pill.name}) ${what}`, "manual", now),
      ...state.log,
    ],
  };
}

export function applySchedule(state: NalamState, pills: Pill[], now: Date): NalamState {
  return {
    ...state,
    pills: normalizeStatuses(pills),
    log: [logEntry(`New daily schedule created: ${pills.length} medicine${pills.length === 1 ? "" : "s"}`, "system", now), ...state.log],
  };
}

const STATUS_EMOJI: Record<PillStatus, string> = { taken: "✅", due: "⏰", upcoming: "🕘", missed: "❗" };

export function buildFamilyUpdate(state: NalamState, now: Date): string {
  const lines = [`💚 Nalam Voice — ${format(now, "EEE, d MMM")} update`, ""];
  for (const p of state.pills) {
    const s = SLOT_META[p.slot];
    const status =
      p.status === "taken" && p.takenAt ? `Taken at ${formatTime(p.takenAt)}` : STATUS_LABEL[p.status];
    lines.push(`${STATUS_EMOJI[p.status]} ${s.label} · ${p.name}${p.dose ? ` ${p.dose}` : ""} (${STRIP_LABEL[p.strip]}) — ${status}`);
  }
  const taken = state.pills.filter((p) => p.status === "taken").length;
  lines.push("", `${taken} of ${state.pills.length} medicines taken today.`);
  const low = lowStock(state);
  if (low.length) lines.push(`🛒 Refill soon: ${low.map((l) => `${l.name} (${l.left} left)`).join(", ")}`);
  const lastVoice = state.log.find((l) => l.via === "voice");
  if (lastVoice) lines.push(`Last check-in: ${formatTime(lastVoice.at)} — ${lastVoice.text}`);
  return lines.join("\n");
}

// ---------- Stock (tablets left at home) ----------

export const LOW_STOCK_AT = 5;

export function stockKey(name: string): string {
  return name.trim().toLowerCase();
}

/** Replace the pill list and adjust tablets-left for any pill that became (or stopped being) taken. */
export function commitPills(state: NalamState, pills: Pill[]): NalamState {
  const stock = { ...state.stock };
  for (const next of pills) {
    const prev = state.pills.find((p) => p.id === next.id);
    if (!prev) continue;
    const key = stockKey(next.name);
    if (stock[key] === undefined) continue;
    if (prev.status !== "taken" && next.status === "taken") stock[key] = Math.max(0, (stock[key] ?? 0) - 1);
    if (prev.status === "taken" && next.status !== "taken") stock[key] = (stock[key] ?? 0) + 1;
  }
  return { ...state, pills, stock };
}

export function dosesPerDay(state: NalamState, name: string): number {
  return state.pills.filter((p) => stockKey(p.name) === stockKey(name)).length || 1;
}

export interface StockInfo {
  name: string;
  left: number;
  daysLeft: number;
  low: boolean;
}

export function stockList(state: NalamState): StockInfo[] {
  const seen = new Set<string>();
  const out: StockInfo[] = [];
  for (const p of state.pills) {
    const key = stockKey(p.name);
    if (seen.has(key) || state.stock[key] === undefined) continue;
    seen.add(key);
    const left = state.stock[key] ?? 0;
    out.push({ name: p.name, left, daysLeft: Math.floor(left / dosesPerDay(state, p.name)), low: left <= LOW_STOCK_AT });
  }
  return out;
}

export function lowStock(state: NalamState): StockInfo[] {
  return stockList(state).filter((s) => s.low);
}

export function setStock(state: NalamState, name: string, left: number, now: Date): NalamState {
  const n = Math.max(0, Math.round(left));
  return {
    ...state,
    stock: { ...state.stock, [stockKey(name)]: n },
    log: [logEntry(`Stock updated: ${name} — ${n} tablets at home`, "manual", now), ...state.log],
  };
}

// ---------- Prescription scan (AI reads the photo, these rules turn it into pill cards) ----------

export interface ExtractedMedicine {
  name: string;
  dose: string | null;
  morning: boolean;
  afternoon: boolean;
  night: boolean;
  beforeFood: boolean;
  durationDays: number | null;
  quantity: number | null;
  instructions: string | null;
}

/** "1-0-1" style doctor shorthand → which parts of the day. */
export function slotsOf(m: Pick<ExtractedMedicine, "morning" | "afternoon" | "night">): TimeSlot[] {
  const s = SLOTS.filter((slot) => m[slot]);
  return s.length ? s : ["morning"];
}

export function pillsFromExtraction(
  meds: ExtractedMedicine[],
  now: Date,
  stripOffset = 0,
): { pills: Pill[]; stock: Record<string, number> } {
  const pills: Pill[] = [];
  const stock: Record<string, number> = {};
  meds
    .filter((m) => m.name.trim())
    .forEach((m, i) => {
      const slots = slotsOf(m);
      const days = m.durationDays && m.durationDays > 0 ? Math.round(m.durationDays) : undefined;
      const strip = STRIP_CYCLE[(stripOffset + i) % STRIP_CYCLE.length] ?? "blue";
      const name = titleCase(m.name.trim());
      for (const slot of slots) {
        pills.push({
          id: makeId(),
          name,
          dose: (m.dose ?? "").replace(/\s+/g, "").toLowerCase(),
          slot,
          meal: m.beforeFood ? "before" : "after",
          strip,
          status: "upcoming",
          endsOn: days ? dayKey(addDays(now, days - 1)) : undefined,
          note: m.instructions?.trim() || undefined,
        });
      }
      const qty = m.quantity && m.quantity > 0 ? Math.round(m.quantity) : days ? days * slots.length : undefined;
      if (qty !== undefined) stock[stockKey(name)] = qty;
    });
  return { pills, stock };
}

export function addMedicines(
  state: NalamState,
  pills: Pill[],
  stock: Record<string, number>,
  now: Date,
  mode: "add" | "replace",
): NalamState {
  const base = mode === "replace" ? [] : state.pills;
  const names = [...new Set(pills.map((p) => p.name))];
  return {
    ...state,
    pills: normalizeStatuses([...base, ...pills]),
    stock: { ...(mode === "replace" ? {} : state.stock), ...stock },
    log: [
      logEntry(
        `${mode === "replace" ? "New schedule from prescription" : "Added from prescription"}: ${names.join(", ")}`,
        "system",
        now,
      ),
      ...state.log,
    ],
  };
}

// ---------- Reminders ----------

/** How long after the reminder time we still pop it up (so opening the app late doesn't replay old alarms). */
export const REMINDER_WINDOW_MIN = 180;
export const SNOOZE_MIN = 10;

export function reminderAt(slot: TimeSlot, times: ReminderTimes, now: Date): Date {
  const [h, m] = (times[slot] ?? DEFAULT_REMINDER_TIMES[slot]).split(":").map(Number);
  const d = new Date(now);
  d.setHours(h ?? 8, m ?? 0, 0, 0);
  return d;
}

export function pendingInSlot(state: NalamState, slot: TimeSlot): Pill[] {
  return state.pills.filter((p) => p.slot === slot && (p.status === "due" || p.status === "upcoming"));
}

/** The part of the day whose reminder should be showing right now, if any. */
export function slotNeedingReminder(state: NalamState, now: Date): TimeSlot | undefined {
  const t = now.getTime();
  return SLOTS.find((slot) => {
    if (pendingInSlot(state, slot).length === 0) return false;
    const rec = state.reminders[slot];
    if (rec?.snoozeUntil) return t >= rec.snoozeUntil;
    if (rec?.shownAt) return false;
    const at = reminderAt(slot, state.reminderTimes, now).getTime();
    return t >= at && t < at + REMINDER_WINDOW_MIN * 60_000;
  });
}

export function snoozeReminder(state: NalamState, slot: TimeSlot, now: Date): NalamState {
  return {
    ...state,
    reminders: { ...state.reminders, [slot]: { shownAt: now.getTime(), snoozeUntil: now.getTime() + SNOOZE_MIN * 60_000 } },
    log: [logEntry(`${SLOT_META[slot].label} reminder snoozed for ${SNOOZE_MIN} minutes`, "reminder", now), ...state.log],
  };
}

export function dismissReminder(state: NalamState, slot: TimeSlot, now: Date): NalamState {
  return { ...state, reminders: { ...state.reminders, [slot]: { shownAt: now.getTime() } } };
}

/** Parent taps "I took them" on a reminder: every pending pill in that part of the day is marked taken. */
export function confirmSlotTaken(state: NalamState, slot: TimeSlot, now: Date): NalamState {
  const pending = pendingInSlot(state, slot);
  let pills = state.pills;
  for (const p of pending) pills = markPill(pills, p.id, "taken", now);
  const strips = [...new Set(pending.map((p) => STRIP_LABEL[p.strip]))].join(" + ");
  return {
    ...commitPills(state, pills),
    reminders: { ...state.reminders, [slot]: { shownAt: now.getTime() } },
    log: [logEntry(`Parent confirmed from reminder: ${SLOT_META[slot].label} ${strips} Taken`, "reminder", now), ...state.log],
  };
}

export function setReminderTime(state: NalamState, slot: TimeSlot, hhmm: string): NalamState {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return state;
  const { [slot]: _drop, ...rest } = state.reminders;
  return { ...state, reminderTimes: { ...state.reminderTimes, [slot]: hhmm }, reminders: rest };
}

export function formatHHMM(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(2000, 0, 1, h ?? 0, m ?? 0);
  return format(d, "h:mm a");
}

export function replyReminder(slot: TimeSlot, pills: Pill[], lang: Lang): string {
  const first = pills[0];
  if (!first) return replyAllDone(lang);
  const strips = [...new Set(pills.map((p) => STRIP_LABEL[p.strip]))].join(lang === "en" ? " and " : ", ");
  const s = SLOT_META[slot];
  if (lang === "ta") return `Vanakkam! Ippo unga ${s.ta} maathirai time. ${mealTa(first)}, ${strips} podunga.`;
  if (lang === "hi") return `Namaste! Abhi aapki ${s.hi} ki dawai ka samay hai. ${mealHi(first)} ${strips} le lijiye.`;
  return `Hello! It's time for your ${s.label.toLowerCase()} medicine. ${mealPhrase(first)}, please take the ${strips}.`;
}

// ---------- Phone calendar alarms (.ics) ----------

function icsDate(d: Date): string {
  return format(d, "yyyyMMdd'T'HHmmss");
}

function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** A calendar file with one daily repeating alarm per part of the day — works even when the app is closed. */
export function buildCalendarFile(state: NalamState, now: Date): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nalam Voice//Medicine Reminders//EN", "CALSCALE:GREGORIAN"];
  for (const slot of SLOTS) {
    const pills = state.pills.filter((p) => p.slot === slot);
    if (!pills.length) continue;
    const start = reminderAt(slot, state.reminderTimes, now);
    const meds = pills.map((p) => `${p.name}${p.dose ? ` ${p.dose}` : ""} (${STRIP_LABEL[p.strip]})`).join(", ");
    const ends = pills.every((p) => p.endsOn) ? pills.map((p) => p.endsOn!).sort().at(-1) : undefined;
    const rrule = ends ? `RRULE:FREQ=DAILY;UNTIL=${ends.replace(/-/g, "")}T235959` : "RRULE:FREQ=DAILY";
    lines.push(
      "BEGIN:VEVENT",
      `UID:nalam-${slot}-${dayKey(now)}@nalamvoice`,
      `DTSTAMP:${icsDate(now)}`,
      `DTSTART:${icsDate(start)}`,
      "DURATION:PT15M",
      rrule,
      `SUMMARY:${icsEscape(`💊 ${SLOT_META[slot].label} medicines — ${mealPhrase(pills[0]!)}`)}`,
      `DESCRIPTION:${icsEscape(meds)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(`Time for ${meds}`)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// ---------- Weekly progress ----------

export interface WeekDay extends DaySummary {
  label: string;
  isToday: boolean;
}

export function weekSummary(state: NalamState, now: Date): WeekDay[] {
  const out: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = dayKey(d);
    if (i === 0) {
      out.push({
        day: key,
        label: format(d, "EEE"),
        isToday: true,
        taken: state.pills.filter((p) => p.status === "taken").length,
        total: state.pills.length,
      });
      continue;
    }
    const h = state.history.find((x) => x.day === key);
    out.push({ day: key, label: format(d, "EEE"), isToday: false, taken: h?.taken ?? 0, total: h?.total ?? 0 });
  }
  return out;
}

/** Percentage of scheduled doses taken over the days that had any. */
export function adherencePercent(week: WeekDay[]): number {
  const total = week.reduce((a, d) => a + d.total, 0);
  if (!total) return 0;
  return Math.round((week.reduce((a, d) => a + d.taken, 0) / total) * 100);
}

/** Days in a row with every medicine taken, counting back from yesterday (today counts once complete). */
export function streakDays(week: WeekDay[]): number {
  let n = 0;
  const today = week.at(-1);
  if (today && today.total > 0 && today.taken === today.total) n++;
  for (let i = week.length - 2; i >= 0; i--) {
    const d = week[i]!;
    if (d.total > 0 && d.taken === d.total) n++;
    else break;
  }
  return n;
}

// ---------- Time window to take each dose (auto-missed after it) ----------

/** The moment a part-of-day's dose stops being "on time" and is marked missed. */
export function missDeadline(slot: TimeSlot, state: Pick<NalamState, "reminderTimes" | "missAfterMin">, now: Date): Date {
  return new Date(reminderAt(slot, state.reminderTimes, now).getTime() + state.missAfterMin * 60_000);
}

export function setMissAfter(state: NalamState, minutes: number, now: Date): NalamState {
  const m = Math.max(15, Math.min(12 * 60, Math.round(minutes)));
  if (m === state.missAfterMin) return state;
  return {
    ...state,
    missAfterMin: m,
    log: [logEntry(`Time to take each dose set to ${durationLabel(m)} — late doses are marked missed`, "manual", now), ...state.log],
  };
}

/** Any pending dose whose time window has passed becomes Missed, with one log line per part of the day. */
export function autoMarkMissed(state: NalamState, now: Date): NalamState {
  const t = now.getTime();
  let pills = state.pills;
  const lines: LogEntry[] = [];
  for (const slot of SLOTS) {
    const pending = pills.filter((p) => p.slot === slot && (p.status === "due" || p.status === "upcoming"));
    if (!pending.length) continue;
    const deadline = missDeadline(slot, state, now);
    if (t < deadline.getTime()) continue;
    for (const p of pending) pills = markPill(pills, p.id, "missed", now);
    const strips = [...new Set(pending.map((p) => STRIP_LABEL[p.strip]))].join(" + ");
    lines.unshift(
      logEntry(
        `Auto-marked Missed: ${SLOT_META[slot].label} ${strips} — not taken by ${format(deadline, "h:mm a")}`,
        "system",
        now,
      ),
    );
  }
  if (!lines.length) return state;
  return { ...commitPills(state, pills), log: [...lines, ...state.log] };
}

export function durationLabel(min: number): string {
  if (min % 60 === 0) return `${min / 60} hour${min === 60 ? "" : "s"}`;
  if (min > 60) return `${Math.floor(min / 60)} h ${min % 60} min`;
  return `${min} min`;
}

export function addMinutesHHMM(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = ((((h ?? 0) * 60 + (m ?? 0) + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** "1:30 PM – 3:30 PM" */
export function doseWindowText(state: Pick<NalamState, "reminderTimes" | "missAfterMin">, slot: TimeSlot): string {
  const start = state.reminderTimes[slot];
  return `${formatHHMM(start)} – ${formatHHMM(addMinutesHHMM(start, state.missAfterMin))}`;
}

export function takeWithinText(state: Pick<NalamState, "reminderTimes" | "missAfterMin">, slot: TimeSlot, lang: Lang): string {
  const start = formatHHMM(state.reminderTimes[slot]);
  const end = formatHHMM(addMinutesHHMM(state.reminderTimes[slot], state.missAfterMin));
  if (lang === "ta") return `${start} – ${end} kulla podunga`;
  if (lang === "hi") return `${start} se ${end} ke beech lijiye`;
  return `Take between ${start} and ${end}`;
}

// ---------- Lock-screen alarms (sent from the server when the app is closed) ----------

export interface PushSync {
  plan: Partial<Record<TimeSlot, PushSlotPlan>>;
  doneDay: string;
  doneSlots: TimeSlot[];
  missAfterMin: number;
}

const ALARM_COPY: Record<Lang, { title: (slot: string) => string; nudgeTitle: (slot: string) => string; nudgeBody: (end: string) => string }> = {
  en: {
    title: (s) => `💊 ${s} medicine time`,
    nudgeTitle: (s) => `⏰ ${s} medicine not taken yet`,
    nudgeBody: (end) => `Please take it before ${end}, or it will be marked missed.`,
  },
  ta: {
    title: (s) => `💊 ${s} maathirai time`,
    nudgeTitle: (s) => `⏰ ${s} maathirai innum podala`,
    nudgeBody: (end) => `${end}-kulla podunga, illana missed nu mark aagidum.`,
  },
  hi: {
    title: (s) => `💊 ${s} ki dawai ka samay`,
    nudgeTitle: (s) => `⏰ ${s} ki dawai abhi tak nahi li`,
    nudgeBody: (end) => `${end} se pehle le lijiye, warna missed mark ho jayegi.`,
  },
};

/** What the server needs to ring the phone at each medicine time, in the parent's language. */
export function buildPushSync(state: NalamState, lang: Lang): PushSync {
  const plan: Partial<Record<TimeSlot, PushSlotPlan>> = {};
  const doneSlots: TimeSlot[] = [];
  const copy = ALARM_COPY[lang];
  for (const slot of SLOTS) {
    const pills = state.pills.filter((p) => p.slot === slot);
    if (!pills.length) continue;
    const label = lang === "en" ? SLOT_META[slot].label : titleCase(lang === "ta" ? SLOT_META[slot].ta : SLOT_META[slot].hi);
    const time = state.reminderTimes[slot];
    const end = formatHHMM(addMinutesHHMM(time, state.missAfterMin));
    const until = pills.every((p) => p.endsOn) ? pills.map((p) => p.endsOn!).sort().at(-1) : undefined;
    plan[slot] = {
      time,
      title: copy.title(label),
      body: replyReminder(slot, pills, lang),
      nudgeTitle: copy.nudgeTitle(label),
      nudgeBody: copy.nudgeBody(end),
      ...(until ? { until } : {}),
    };
    if (pendingInSlot(state, slot).length === 0) doneSlots.push(slot);
  }
  return { plan, doneDay: state.day, doneSlots, missAfterMin: state.missAfterMin };
}

// ---------- Live voice talk ----------

/** Plain-text summary of today's medicines that the live voice helper may refer to (no log, no personal data). */
export function buildVoiceContext(state: NalamState, now: Date): string {
  const lines = [`Today is ${format(now, "EEEE, d MMMM")}, current time ${format(now, "h:mm a")}.`];
  for (const slot of SLOTS) {
    const pills = state.pills.filter((p) => p.slot === slot);
    if (!pills.length) continue;
    lines.push(`${SLOT_META[slot].label} (take ${doseWindowText(state, slot)}):`);
    for (const p of pills) {
      const extra = [p.endsOn ? `course ends ${p.endsOn}` : "", p.note ?? ""].filter(Boolean).join("; ");
      lines.push(
        `- ${p.name}${p.dose ? ` ${p.dose}` : ""}, ${STRIP_LABEL[p.strip]}, ${plainLabel(p.name)}, ${mealPhrase(p).toLowerCase()} — ${STATUS_LABEL[p.status]}${extra ? ` (${extra})` : ""}`,
      );
    }
  }
  const low = lowStock(state);
  if (low.length) lines.push(`Running low: ${low.map((l) => `${l.name} (${l.left} left)`).join(", ")}.`);
  return lines.join("\n").slice(0, 2000);
}
