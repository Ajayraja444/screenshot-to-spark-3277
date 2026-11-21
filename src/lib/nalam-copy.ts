import type { Lang } from "./nalam";

export const PARENT_COPY: Record<
  Lang,
  {
    nextMedicine: string;
    allDoneTitle: string;
    allDoneBody: string;
    trySaying: string;
    chips: [string, string, string];
    tap: string;
    tapHint: string;
    listening: string;
    speaking: string;
    youSaid: string;
    nalamSays: string;
    didntHear: string;
    micBlocked: string;
    alarmPrompt: string;
  }
> = {
  en: {
    nextMedicine: "Next medicine",
    allDoneTitle: "All done for today",
    allDoneBody: "Every medicine is taken. Rest well.",
    trySaying: "Try saying",
    chips: ["What pill do I take now?", "I took my afternoon tablet", "What is this Dolo pill for?"],
    tap: "TAP & SPEAK",
    tapHint: "Ask me anything about your medicine",
    listening: "I'm listening…",
    speaking: "Speaking · tap to stop",
    youSaid: "You said",
    nalamSays: "Nalam Voice",
    didntHear: "Sorry, I didn't hear you. Please tap the button and speak again.",
    micBlocked: "Please allow the microphone so I can hear you.",
    alarmPrompt: "Get a medicine alarm on this phone, even when the app is closed.",
  },
  ta: {
    nextMedicine: "Adutha maathirai",
    allDoneTitle: "Innaiku ellaam mudinjiduchu",
    allDoneBody: "Ellaa tablet-um eduthuteenga. Nalla rest edunga.",
    trySaying: "Ippadi kelunga",
    chips: ["Ippo enna maathirai podanum?", "Naan afternoon tablet saapten", "Indha Dolo tablet edhukku?"],
    tap: "TAP & SPEAK",
    tapHint: "Thottu pesunga, naan ketkuren",
    listening: "Kekkuren…",
    speaking: "Pesuren · niruththa thodunga",
    youSaid: "Neenga sonnadhu",
    nalamSays: "Nalam Voice",
    didntHear: "Mannikkanum, kekkala. Thirumba button-a thottu pesunga.",
    micBlocked: "Microphone-ku permission kudunga, appo dhaan naan ketka mudiyum.",
    alarmPrompt: "App moodi irundhaalum, maathirai time-ku phone-la alarm varum.",
  },
  hi: {
    nextMedicine: "Agli dawai",
    allDoneTitle: "Aaj ka sab ho gaya",
    allDoneBody: "Saari dawaiyan le li hain. Aaram kijiye.",
    trySaying: "Aise boliye",
    chips: ["Abhi kaunsi dawai leni hai?", "Maine dopahar ki goli le li", "Yeh Dolo goli kis liye hai?"],
    tap: "TAP & SPEAK",
    tapHint: "Dabaiye aur apni dawai ke baare mein poochiye",
    listening: "Sun rahi hoon…",
    speaking: "Bol rahi hoon · rokne ke liye dabaiye",
    youSaid: "Aapne kaha",
    nalamSays: "Nalam Voice",
    didntHear: "Maaf kijiye, sunai nahi diya. Button dabakar phir se boliye.",
    micBlocked: "Kripya microphone ki permission dijiye, tabhi main sun paungi.",
    alarmPrompt: "App band ho tab bhi, dawai ke samay phone par alarm aayega.",
  },
};
