import { AudioLines } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGS, type Lang } from "@/lib/nalam";

export type Mode = "parent" | "caregiver";

export function AppHeader({
  mode,
  onMode,
  lang,
  onLang,
}: {
  mode: Mode;
  onMode: (m: Mode) => void;
  lang: Lang;
  onLang: (l: Lang) => void;
}) {
  return (
    <header className="space-y-3 pt-4">
      <div className="flex items-center justify-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
          <AudioLines className="size-5" strokeWidth={2.4} aria-hidden />
        </span>
        <h1 className="text-2xl font-bold text-foreground">Nalam Voice</h1>
      </div>

      <div
        role="tablist"
        aria-label="Who is using the app"
        className="grid grid-cols-2 rounded-full border border-border bg-card p-1 shadow-soft"
      >
        {(
          [
            ["parent", "Parent Mode"],
            ["caregiver", "Family Caregiver Mode"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={mode === id}
            onClick={() => onMode(id)}
            className={cn(
              "rounded-full px-3 py-2 font-display text-[0.85rem] font-semibold leading-tight transition-all",
              mode === id
                ? "bg-primary text-primary-foreground shadow-soft"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="radiogroup" aria-label="Language" className="flex justify-center gap-2">
        {LANGS.map((l) => (
          <button
            key={l.id}
            role="radio"
            aria-checked={lang === l.id}
            onClick={() => onLang(l.id)}
            className={cn(
              "rounded-full border px-4 py-1 text-sm font-semibold transition-colors",
              lang === l.id
                ? "border-primary bg-primary-soft text-primary-deep"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
    </header>
  );
}
