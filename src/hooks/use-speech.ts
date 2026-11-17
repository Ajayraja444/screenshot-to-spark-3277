import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceState = "idle" | "listening" | "speaking";

/* Minimal typing for the Web Speech recognition API (not in lib.dom for all browsers). */
interface RecognitionResultList {
  length: number;
  [index: number]: { isFinal: boolean; 0: { transcript: string } };
}
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: RecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => RecognitionLike;

function getRecognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Make subtitles sound natural when read aloud. */
export function toSpeakable(text: string): string {
  return text
    .replace(/(\d+(?:\.\d+)?)\s*mg\b/gi, "$1 milligram")
    .replace(/(\d+(?:\.\d+)?)\s*mcg\b/gi, "$1 microgram")
    .replace(/\bBP\b/g, "B P")
    .replace(/&/g, " and ")
    .replace(/—/g, ", ");
}

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
  const indian = voices.filter((v) => norm(v) === "en-in");
  return (
    indian.find((v) => /female|heera|veena|neerja|google/i.test(v.name)) ??
    indian[0] ??
    voices.find((v) => norm(v) === "en-gb") ??
    voices.find((v) => norm(v).startsWith("en"))
  );
}

export function useSpeech() {
  const [state, setState] = useState<VoiceState>("idle");
  const [interim, setInterim] = useState("");
  const [canListen, setCanListen] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const recRef = useRef<RecognitionLike | null>(null);

  useEffect(() => {
    setCanListen(Boolean(getRecognitionCtor()));
    const hasTts = "speechSynthesis" in window;
    setCanSpeak(hasTts);
    if (hasTts) window.speechSynthesis.getVoices();
    return () => {
      recRef.current?.abort();
      if (hasTts) window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(toSpeakable(text));
    u.lang = "en-IN";
    u.rate = 0.86;
    u.pitch = 1;
    const voice = pickVoice(synth.getVoices());
    if (voice) u.voice = voice;
    u.onend = () => setState("idle");
    u.onerror = () => setState("idle");
    setState("speaking");
    synth.speak(u);
  }, []);

  const listen = useCallback(
    (onFinal: (text: string) => void, onError?: (code: string) => void) => {
      const Ctor = getRecognitionCtor();
      if (!Ctor) {
        onError?.("unsupported");
        return;
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      const rec = new Ctor();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      let finalText = "";
      let errorCode: string | null = null;
      rec.onresult = (e) => {
        let text = "";
        let allFinal = true;
        for (let i = 0; i < e.results.length; i++) {
          const r = e.results[i];
          if (!r) continue;
          text += r[0].transcript;
          if (!r.isFinal) allFinal = false;
        }
        setInterim(text);
        if (allFinal) finalText = text;
      };
      rec.onerror = (e) => {
        errorCode = e.error;
      };
      rec.onend = () => {
        recRef.current = null;
        setInterim("");
        setState((s) => (s === "listening" ? "idle" : s));
        if (finalText.trim()) onFinal(finalText.trim());
        else if (errorCode !== "aborted") onError?.(errorCode ?? "no-speech");
      };
      recRef.current = rec;
      setInterim("");
      setState("listening");
      try {
        rec.start();
      } catch {
        recRef.current = null;
        setState("idle");
        onError?.("start-failed");
      }
    },
    [],
  );

  const stop = useCallback(() => {
    recRef.current?.abort();
    recRef.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setInterim("");
    setState("idle");
  }, []);

  return { state, interim, canListen, canSpeak, speak, listen, stop };
}
