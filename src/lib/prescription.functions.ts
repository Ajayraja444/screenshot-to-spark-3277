import { createServerFn } from "@tanstack/react-start";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_BASE64 = 11_500_000; // ≈ 8 MB file

export const readPrescription = createServerFn({ method: "POST" })
  .inputValidator((input: { fileName: string; mimeType: string; base64: string }) => {
    if (!input || typeof input.base64 !== "string" || !input.base64) throw new Error("No file received");
    if (!ALLOWED.includes(input.mimeType)) throw new Error("Please upload a photo (JPG/PNG) or a PDF");
    if (input.base64.length > MAX_BASE64) throw new Error("File is too large — please keep it under 8 MB");
    return { fileName: String(input.fileName || "prescription").slice(0, 120), mimeType: input.mimeType, base64: input.base64 };
  })
  .handler(async ({ data }) => {
    const { extractPrescription } = await import("./prescription.server");
    return extractPrescription(data);
  });
