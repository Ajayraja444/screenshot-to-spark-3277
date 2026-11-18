import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, FileText, ImageUp, Loader2, Mic, Plus, ScanLine, Sparkles, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SLOTS,
  SLOT_META,
  addMedicines,
  applySchedule,
  parsePrescription,
  pillsFromExtraction,
  type ExtractedMedicine,
  type NalamState,
} from "@/lib/nalam";
import { readPrescription } from "@/lib/prescription.functions";
import { fileToPayload } from "@/lib/image-file";
import { useSpeech } from "@/hooks/use-speech";
import samplePrescription from "@/assets/sample-prescription.jpg";

const EXAMPLE =
  "Metformin 500mg morning after breakfast, Dolo 650mg afternoon after lunch, Amlodipine 5mg night after dinner";

type Phase =
  | { kind: "idle" }
  | { kind: "reading"; preview?: string | undefined; fileName: string }
  | { kind: "review"; preview?: string | undefined; meds: ExtractedMedicine[]; note: string | null }
  | { kind: "error"; preview?: string | undefined; message: string };

interface Props {
  state: NalamState;
  setState: (s: NalamState) => void;
}

export function ScanPrescription({ state, setState }: Props) {
  const [tab, setTab] = useState<"scan" | "type">("scan");
  return (
    <section className="animate-rise overflow-hidden rounded-3xl border border-border bg-card shadow-card">
      <div className="flex items-start gap-3 p-5 pb-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <ScanLine className="size-6" aria-hidden />
        </span>
        <div>
          <h2 className="text-xl font-bold">Add a prescription</h2>
          <p className="text-base text-muted-foreground">Snap the doctor's slip — we'll make the pill cards and reminders.</p>
        </div>
      </div>
      <div role="tablist" className="mx-5 grid grid-cols-2 rounded-full bg-muted p-1">
        {(
          [
            ["scan", "Scan photo"],
            ["type", "Type or speak"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "rounded-full py-2 font-display text-sm font-semibold transition-all",
              tab === id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="p-5">{tab === "scan" ? <ScanPanel state={state} setState={setState} /> : <TypePanel state={state} setState={setState} />}</div>
    </section>
  );
}

function ScanPanel({ state, setState }: Props) {
  const read = useServerFn(readPrescription);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [replace, setReplace] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    let preview: string | undefined;
    try {
      const payload = await fileToPayload(file);
      preview = payload.preview;
      setPhase({ kind: "reading", preview, fileName: file.name });
      const res = await read({ data: { fileName: payload.fileName, mimeType: payload.mimeType, base64: payload.base64 } });
      if (!res.ok) {
        setPhase({ kind: "error", preview, message: res.error });
        return;
      }
      setPhase({ kind: "review", preview, meds: res.medicines, note: res.doctorNote });
    } catch (err) {
      setPhase({
        kind: "error",
        preview,
        message: err instanceof Error ? err.message : "Couldn't read that file. Please try again.",
      });
    }
  };

  const trySample = async () => {
    const blob = await fetch(samplePrescription).then((r) => r.blob());
    void handleFile(new File([blob], "sample-prescription.jpg", { type: blob.type || "image/jpeg" }));
  };

  const update = (i: number, patch: Partial<ExtractedMedicine>) =>
    setPhase((p) => (p.kind === "review" ? { ...p, meds: p.meds.map((m, j) => (j === i ? { ...m, ...patch } : m)) } : p));
  const remove = (i: number) =>
    setPhase((p) => (p.kind === "review" ? { ...p, meds: p.meds.filter((_, j) => j !== i) } : p));
  const addRow = () =>
    setPhase((p) =>
      p.kind === "review"
        ? {
            ...p,
            meds: [
              ...p.meds,
              { name: "", dose: null, morning: true, afternoon: false, night: false, beforeFood: false, durationDays: null, quantity: null, instructions: null },
            ],
          }
        : p,
    );

  const confirm = () => {
    if (phase.kind !== "review") return;
    const now = new Date();
    const { pills, stock } = pillsFromExtraction(phase.meds, now, replace ? 0 : state.pills.length);
    if (!pills.length) {
      toast.error("Please keep at least one medicine with a name.");
      return;
    }
    setState(addMedicines(state, pills, stock, now, replace ? "replace" : "add"));
    toast.success(`${pills.length} pill card${pills.length === 1 ? "" : "s"} added with reminders`);
    setPhase({ kind: "idle" });
  };

  const inputs = (
    <>
      <input ref={uploadRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />
    </>
  );

  if (phase.kind === "reading") {
    return (
      <div className="flex flex-col items-center gap-4 py-2 text-center" aria-live="polite">
        <div className="relative h-56 w-44 overflow-hidden rounded-2xl border border-border bg-muted shadow-soft">
          {phase.preview ? (
            <img src={phase.preview} alt="Prescription being read" className="size-full object-cover" />
          ) : (
            <FileText className="absolute inset-0 m-auto size-14 text-muted-foreground" aria-hidden />
          )}
          <span className="absolute inset-x-0 h-1 animate-scan rounded-full bg-primary shadow-[0_0_18px_4px] shadow-primary/60" aria-hidden />
        </div>
        <p className="flex items-center gap-2 font-display text-lg font-semibold text-primary">
          <Loader2 className="size-5 animate-spin" aria-hidden /> Reading the prescription…
        </p>
        <p className="text-base text-muted-foreground">Finding each medicine, its timing and how many days.</p>
      </div>
    );
  }

  if (phase.kind === "review") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-taken-soft p-3">
          {phase.preview && <img src={phase.preview} alt="" className="h-14 w-11 rounded-lg object-cover" />}
          <p className="text-base font-semibold text-taken-ink">
            Found {phase.meds.length} medicine{phase.meds.length === 1 ? "" : "s"}. Please check before adding.
          </p>
        </div>
        {phase.note && (
          <p className="rounded-2xl bg-sun-soft p-3 text-base text-foreground">
            <span className="font-semibold">Doctor's advice:</span> {phase.note}
          </p>
        )}
        <ul className="space-y-3">
          {phase.meds.map((m, i) => (
            <MedEditor key={i} med={m} onChange={(p) => update(i, p)} onRemove={() => remove(i)} />
          ))}
        </ul>
        <button onClick={addRow} className="inline-flex items-center gap-1.5 text-base font-semibold text-primary hover:underline">
          <Plus className="size-4" aria-hidden /> Add another medicine
        </button>
        <label className="flex items-center gap-3 rounded-2xl border border-border p-3 text-base">
          <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="size-5 accent-primary" />
          Replace the current medicine list (otherwise add to it)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={confirm}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-display text-lg font-semibold text-primary-foreground shadow-soft hover:bg-primary-deep"
          >
            <Sparkles className="size-5" aria-hidden /> Create pill cards & reminders
          </button>
          <button
            onClick={() => setPhase({ kind: "idle" })}
            className="rounded-full border-2 border-border px-6 py-3 font-display text-base font-semibold text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {inputs}
      {phase.kind === "error" && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-missed-soft p-3 text-base text-missed-ink">
          <X className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>{phase.message}</p>
        </div>
      )}
      <button
        onClick={() => uploadRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className="group flex w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-primary/35 bg-primary-soft/50 px-6 py-8 text-center transition-colors hover:border-primary hover:bg-primary-soft"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-card text-primary shadow-soft transition-transform group-hover:scale-105">
          <ImageUp className="size-7" aria-hidden />
        </span>
        <span className="font-display text-lg font-semibold text-foreground">Upload prescription or report</span>
        <span className="text-base text-muted-foreground">Photo or PDF · drag & drop works too</span>
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => cameraRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-display text-base font-semibold text-primary-foreground shadow-soft hover:bg-primary-deep"
        >
          <Camera className="size-5" aria-hidden /> Take photo
        </button>
        <button
          onClick={() => void trySample()}
          className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-primary/40 px-4 py-3 font-display text-base font-semibold text-primary hover:border-primary"
        >
          <FileText className="size-5" aria-hidden /> Try a sample
        </button>
      </div>
      <p className="text-sm text-muted-foreground">
        AI reads the slip for you — always double-check doses with the doctor or pharmacist.
      </p>
    </div>
  );
}

function MedEditor({
  med,
  onChange,
  onRemove,
}: {
  med: ExtractedMedicine;
  onChange: (p: Partial<ExtractedMedicine>) => void;
  onRemove: () => void;
}) {
  return (
    <li className="rounded-2xl border border-border bg-background p-3">
      <div className="flex gap-2">
        <input
          value={med.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Medicine name"
          aria-label="Medicine name"
          className="min-w-0 flex-1 rounded-xl border border-input bg-card px-3 py-2 text-lg font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <input
          value={med.dose ?? ""}
          onChange={(e) => onChange({ dose: e.target.value || null })}
          placeholder="Dose"
          aria-label="Dose"
          className="w-24 rounded-xl border border-input bg-card px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button onClick={onRemove} aria-label={`Remove ${med.name || "medicine"}`} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-missed-ink hover:bg-missed-soft">
          <Trash2 className="size-5" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {SLOTS.map((slot) => (
          <button
            key={slot}
            aria-pressed={med[slot]}
            onClick={() => onChange({ [slot]: !med[slot] } as Partial<ExtractedMedicine>)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
              med[slot] ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
            )}
          >
            {SLOT_META[slot].icon} {SLOT_META[slot].label}
          </button>
        ))}
        <button
          onClick={() => onChange({ beforeFood: !med.beforeFood })}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold text-foreground"
        >
          {med.beforeFood ? "Before food" : "After food"}
        </button>
        <label className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={med.durationDays ?? ""}
            onChange={(e) => onChange({ durationDays: e.target.value ? Number(e.target.value) : null })}
            placeholder="∞"
            aria-label="Number of days"
            className="w-16 rounded-lg border border-input bg-card px-2 py-1 text-base text-foreground"
          />
          days
        </label>
      </div>
      {med.instructions && <p className="mt-2 text-sm text-muted-foreground">📝 {med.instructions}</p>}
    </li>
  );
}

function TypePanel({ state, setState }: Props) {
  const [text, setText] = useState("");
  const speech = useSpeech();

  const createSchedule = () => {
    const pills = parsePrescription(text);
    if (pills.length === 0) {
      toast.error("I couldn't find any medicines", { description: "Try something like “Metformin 500mg morning after breakfast”." });
      return;
    }
    setState(applySchedule(state, pills, new Date()));
    setText("");
    toast.success(`Today's schedule is ready — ${pills.length} medicine${pills.length === 1 ? "" : "s"}`);
  };

  const dictate = () => {
    if (speech.state === "listening") {
      speech.stop();
      return;
    }
    if (!speech.canListen) {
      toast("Voice typing isn't available in this browser", { description: "Please type or paste instead." });
      return;
    }
    speech.listen(
      (t) => setText((prev) => (prev ? `${prev}, ${t}` : t)),
      (code) => {
        if (code !== "no-speech") toast.error("Couldn't hear that — please try again.");
      },
    );
  };

  return (
    <div>
      <div className="relative">
        <textarea
          value={speech.state === "listening" && speech.interim ? `${text}${text ? ", " : ""}${speech.interim}` : text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={EXAMPLE}
          className="w-full resize-none rounded-2xl border border-input bg-background px-4 py-3 pr-16 text-lg leading-relaxed placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          onClick={dictate}
          aria-label={speech.state === "listening" ? "Stop dictation" : "Dictate instructions"}
          className={cn(
            "absolute right-3 top-3 flex size-11 items-center justify-center rounded-full transition-colors",
            speech.state === "listening" ? "bg-missed text-status-on" : "bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground",
          )}
        >
          {speech.state === "listening" ? <Square className="size-4 fill-current" /> : <Mic className="size-5" />}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          onClick={createSchedule}
          disabled={!text.trim()}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-display text-lg font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary-deep disabled:opacity-40"
        >
          <Sparkles className="size-5" aria-hidden /> Create Daily Schedule
        </button>
        <button onClick={() => setText(EXAMPLE)} className="text-base font-semibold text-primary underline-offset-4 hover:underline">
          Use example
        </button>
      </div>
    </div>
  );
}
