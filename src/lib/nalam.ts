import { format } from "date-fns";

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
}

export interface LogEntry {
  id: string;
  at: number;
  text: string;
  via: "voice" | "manual" | "system";
}

export interface NalamState {
  day: string;
  pills: Pill[];
  log: LogEntry[];
}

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
    { id: makeId(), name: "Dolo", dose: "650mg", slot: "afternoon", meal: "after", strip: "blue", status: "due" },
    { id: makeId(), name: "Amlodipine", dose: "5mg", slot: "night", meal: "after", strip: "pink", status: "upcoming" },
  ];
  return {
    day: dayKey(now),
    pills: normalizeStatuses(pills),
    log: [
      { id: makeId(), at: takenAt, text: "Parent confirmed: Morning Silver Strip Taken via Voice", via: "voice" },
    ],
  };
}

/** A new calendar day keeps the schedule but resets every pill to pending. */
export function rollOverDay(state: NalamState, now: Date): NalamState {
  if (state.day === dayKey(now)) return state;
  return {
    day: dayKey(now),
    pills: normalizeStatuses(state.pills.map((p) => ({ ...p, status: "upcoming", takenAt: undefined }))),
    log: [{ id: makeId(), at: now.getTime(), text: "New day started — all medicines reset", via: "system" }],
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

function titleCase(s: string): string {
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
        ...state,
        pills,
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
    ...state,
    pills: markPill(state.pills, id, status, now),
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
  const lastVoice = state.log.find((l) => l.via === "voice");
  if (lastVoice) lines.push(`Last check-in: ${formatTime(lastVoice.at)} — ${lastVoice.text}`);
  return lines.join("\n");
}
