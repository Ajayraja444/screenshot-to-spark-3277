/** Browser-only: turn a picked file into a small base64 payload for the prescription reader. */
export interface FilePayload {
  fileName: string;
  mimeType: string;
  base64: string;
  preview?: string | undefined;
}

const MAX_PDF_BYTES = 8 * 1024 * 1024;
const MAX_SIDE = 1800;

function readAsDataURL(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Couldn't open that file"));
    r.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That photo format isn't supported. Please use a JPG or PNG."));
    img.src = src;
  });
}

export async function fileToPayload(file: File): Promise<FilePayload> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_PDF_BYTES) throw new Error("This PDF is larger than 8 MB. Please use a smaller file or a photo.");
    const url = await readAsDataURL(file);
    return { fileName: file.name, mimeType: "application/pdf", base64: url.split(",")[1] ?? "" };
  }
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo or a PDF of the prescription.");
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn't prepare the photo");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return {
      fileName: file.name.replace(/\.[^.]+$/, "") + ".jpg",
      mimeType: "image/jpeg",
      base64: dataUrl.split(",")[1] ?? "",
      preview: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function downloadText(fileName: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
