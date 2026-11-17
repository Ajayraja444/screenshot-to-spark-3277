// Server-only: reads a prescription photo/PDF with Lovable AI and returns a medicine list.
import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, NoObjectGeneratedError, Output, streamText } from "ai";
import { z } from "zod";
import { AI_GATEWAY_URL, createLovableAiGatewayRunIdFetch } from "./ai-gateway.server";
import type { ExtractedMedicine } from "./nalam";

const MODEL = "openai/gpt-6-astra";

const schema = z.object({
  readable: z.boolean(),
  doctorNote: z.string().nullable(),
  medicines: z.array(
    z.object({
      name: z.string(),
      dose: z.string().nullable(),
      morning: z.boolean(),
      afternoon: z.boolean(),
      night: z.boolean(),
      beforeFood: z.boolean(),
      durationDays: z.number().nullable(),
      quantity: z.number().nullable(),
      instructions: z.string().nullable(),
    }),
  ),
});

const INSTRUCTIONS = `You read doctors' prescriptions and medical reports from India (printed or handwritten) and list every medicine the patient must take.
For each medicine return:
- name: brand or generic name exactly as written, without "Tab."/"Cap."/"Syp." prefixes.
- dose: strength like "500mg", "5mg", "10ml", or null.
- morning / afternoon / night: which parts of the day. Decode shorthand: "1-0-1" = morning+night, "1-1-1" or TDS/TID = all three, BD/BID = morning+night, OD = morning (unless it says night/HS), HS = night. "0-0-1" = night.
- beforeFood: true for "before food", "AC", "empty stomach"; otherwise false.
- durationDays: course length in days ("x 5 days" = 5, "1 week" = 7, "1 month" = 30), or null if continuous / not stated.
- quantity: total tablets prescribed if written (e.g. "10 tabs"), else null.
- instructions: short extra advice in plain English (e.g. "Only when there is fever", "With warm water"), or null.
For SOS / as-needed medicines set morning true and put "Only when needed" in instructions.
Ignore lab values, diagnoses and advice that are not medicines. doctorNote: one short plain-English line of any key advice (diet, follow-up date), or null.
If the image is not a prescription or nothing is legible, set readable false and medicines [].`;

export type ExtractResult =
  | { ok: true; medicines: ExtractedMedicine[]; doctorNote: string | null }
  | { ok: false; error: string };

export async function extractPrescription(input: {
  fileName: string;
  mimeType: string;
  base64: string;
}): Promise<ExtractResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { ok: false, error: "The prescription reader isn't set up yet. Please try again later." };

  const runIdFetch = createLovableAiGatewayRunIdFetch();
  const provider = createOpenAI({
    baseURL: AI_GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const filePart =
    input.mimeType === "application/pdf"
      ? ({ type: "file", filename: input.fileName, data: input.base64, mediaType: "application/pdf" } as const)
      : ({ type: "image", image: new URL(`data:${input.mimeType};base64,${input.base64}`) } as const);

  try {
    const result = streamText({
      model: provider.responses(MODEL),
      instructions: INSTRUCTIONS,
      output: Output.object({ schema }),
      maxRetries: 0,
      messages: [
        {
          role: "user",
          content: [{ type: "text", text: "Read this prescription and list the medicines." }, filePart],
        },
      ],
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    const out = await result.output;
    if (!out.readable || out.medicines.length === 0) {
      return { ok: false, error: "I couldn't find any medicines in that picture. Try a clearer, well-lit photo of the prescription." };
    }
    return { ok: true, medicines: out.medicines.slice(0, 20), doctorNote: out.doctorNote };
  } catch (err) {
    if (NoObjectGeneratedError.isInstance(err)) {
      return { ok: false, error: "I couldn't read that prescription clearly. Please try another photo." };
    }
    if (APICallError.isInstance(err)) {
      const status = err.statusCode ?? 0;
      console.error("Prescription read failed", status, err.responseBody?.slice(0, 300));
      if (status === 402) return { ok: false, error: "The AI reading allowance for this app is used up. Please add credits to keep scanning." };
      if (status === 429) return { ok: false, error: "Lots of people are scanning right now. Please wait a minute and try again." };
      if (status === 400) return { ok: false, error: "That file couldn't be read. Please use a JPG/PNG photo or a PDF under 8 MB." };
      if (status === 403) return { ok: false, error: "The prescription reader isn't available for this app right now." };
      return { ok: false, error: "The prescription reader is having trouble. Please try again in a moment." };
    }
    console.error("Prescription read failed", err);
    return { ok: false, error: "Something went wrong while reading the prescription. Please try again." };
  }
}
