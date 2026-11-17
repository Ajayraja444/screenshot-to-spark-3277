import { cn } from "@/lib/utils";
import { STATUS_LABEL, STRIP_LABEL, type PillStatus, type StripColor } from "@/lib/nalam";

const STRIP_BG: Record<StripColor, string> = {
  blue: "bg-strip-blue",
  pink: "bg-strip-pink",
  green: "bg-strip-green",
  yellow: "bg-strip-yellow",
  orange: "bg-strip-orange",
  silver: "bg-strip-silver",
};

export const STATUS_TINT: Record<PillStatus, string> = {
  taken: "bg-taken-soft",
  due: "bg-due-soft",
  upcoming: "bg-upcoming-soft",
  missed: "bg-missed-soft",
};

export const STATUS_INK: Record<PillStatus, string> = {
  taken: "text-taken-ink",
  due: "text-due-ink",
  upcoming: "text-upcoming-ink",
  missed: "text-missed-ink",
};

const STATUS_SOLID: Record<PillStatus, string> = {
  taken: "bg-taken",
  due: "bg-due",
  upcoming: "bg-upcoming",
  missed: "bg-missed",
};

export function StatusBadge({ status, size = "md" }: { status: PillStatus; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-display font-semibold uppercase tracking-wide text-status-on",
        STATUS_SOLID[status],
        size === "lg" ? "px-4 py-1.5 text-sm" : "px-3 py-1 text-xs",
      )}
    >
      {status === "due" && <span className="size-2 rounded-full bg-status-on animate-pulse" aria-hidden />}
      {STATUS_LABEL[status]}
    </span>
  );
}

/** A little blister-strip drawing so the colour is recognisable at a glance. */
export function StripVisual({ strip, size = "md" }: { strip: StripColor; size?: "sm" | "md" | "lg" }) {
  const dims = { sm: "w-12 h-8 gap-1 p-1.5", md: "w-16 h-11 gap-1.5 p-2", lg: "w-24 h-16 gap-2 p-2.5" }[size];
  return (
    <span
      role="img"
      aria-label={STRIP_LABEL[strip]}
      className={cn("grid shrink-0 grid-cols-4 grid-rows-2 rounded-lg shadow-soft", STRIP_BG[strip], dims)}
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <span key={i} className="rounded-full bg-blister" />
      ))}
    </span>
  );
}
