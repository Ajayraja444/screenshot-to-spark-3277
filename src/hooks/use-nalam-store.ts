import { useCallback, useEffect, useRef, useState } from "react";
import { autoMarkMissed, createSeed, hydrateState, type NalamState } from "@/lib/nalam";

const STORE_KEY = "nalam-voice:day-v1";

/** Today's schedule and family log, kept on this device. Loads after hydration. */
export function useNalamStore() {
  const [state, setStateRaw] = useState<NalamState | null>(null);
  const ref = useRef<NalamState | null>(null);

  useEffect(() => {
    const now = new Date();
    let initial: NalamState;
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      initial = autoMarkMissed(raw ? hydrateState(JSON.parse(raw) as Partial<NalamState>, now) : createSeed(now), now);
    } catch {
      initial = createSeed(now);
    }
    ref.current = initial;
    setStateRaw(initial);
  }, []);

  const setState = useCallback((next: NalamState) => {
    ref.current = next;
    setStateRaw(next);
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked — keep working in memory */
    }
  }, []);

  const getState = useCallback(() => ref.current, []);

  const reset = useCallback(() => setState(createSeed(new Date())), [setState]);

  return { state, setState, getState, reset };
}

/** A small preference (mode, language) remembered on this device. */
export function usePreference<T extends string>(key: string, fallback: T, allowed: readonly T[]) {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    const stored = window.localStorage.getItem(key) as T | null;
    if (stored && allowed.includes(stored)) setValue(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback(
    (v: T) => {
      setValue(v);
      try {
        window.localStorage.setItem(key, v);
      } catch {
        /* ignore */
      }
    },
    [key],
  );
  return [value, update] as const;
}
