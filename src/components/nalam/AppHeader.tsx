import { AudioLines, HeartHandshake, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGS, type Lang } from "@/lib/nalam";

export type Mode = "parent" | "caregiver";

const MODES = [
  { id: "parent", short: "Parent", long: "Parent Mode", Icon: UserRound },
  { id: "caregiver", short: "Family", long: "Family Caregiver", Icon: HeartHandshake },
] as const;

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
    <header className="sticky top-0 z-30 -mx-4 border-b border-border/60 bg-background/80 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-hero text-primary-foreground shadow-soft">
            <AudioLines className="size-5" strokeWidth={2.4} aria-hidden />
          </span>
          <div className="leading-tight">
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">Nalam Voice</h1>
            <p className="hidden text-sm text-muted-foreground sm:block">Your talking medicine helper</p>
          </div>
        </div>

        <div role="radiogroup" aria-label="Language" className="ml-auto flex gap-1 rounded-full border border-border bg-card p-1 shadow-soft md:order-3">
          {LANGS.map((l) => (
            <button
              key={l.id}
              role="radio"
              aria-checked={lang === l.id}
              onClick={() => onLang(l.id)}
              className={cn(
                "rounded-full px-2.5 py-1 text-sm font-semibold transition-colors sm:px-3.5",
                lang === l.id ? "bg-primary-soft text-primary-deep" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div
          role="tablist"
          aria-label="Who is using the app"
          className="grid w-full grid-cols-2 rounded-full border border-border bg-card p-1 shadow-soft md:order-2 md:mx-auto md:w-auto"
        >
          {MODES.map(({ id, short, long, Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              onClick={() => onMode(id)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-full px-4 py-2 font-display text-[0.95rem] font-semibold transition-all md:px-6",
                mode === id ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{long}</span>
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
