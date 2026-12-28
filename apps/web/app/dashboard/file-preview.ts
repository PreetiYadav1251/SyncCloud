export type PreviewKind = "image" | "pdf" | "audio" | "video" | "text";
export type PreviewContent =
  | { kind: "text"; text: string }
  | { kind: Exclude<PreviewKind, "text">; blob: Blob };

const MAX_BINARY_BYTES = 25 * 1024 * 1024;
const MAX_TEXT_BYTES = 1024 * 1024;

export function previewKind(mime: string): PreviewKind | null {
  if (mime === "application/pdf") return "pdf";
  if (["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/bmp"].includes(mime)) return "image";
  if (["audio/mpeg", "audio/mp4", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm", "audio/flac", "audio/aac"].includes(mime)) return "audio";
  if (["video/mp4", "video/webm", "video/ogg", "video/quicktime"].includes(mime)) return "video";
  if (["text/plain", "text/csv", "application/json"].includes(mime)) return "text";
  return null;
}

export async function readPreview(response: Response): Promise<PreviewContent> {
  if (response.status === 404 || response.status === 405 || response.status === 501) {
    throw new Error("The file or native preview endpoint is unavailable. Backend preview support may not be enabled yet.");
  }
  if (response.status === 401 || response.status === 403) throw new Error("You do not have access to preview this file.");
  if (response.status === 413) throw new Error("This file is too large to preview.");
  if (!response.ok) throw new Error(`Unable to load file preview (HTTP ${response.status}).`);

  const mime = (response.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  const kind = previewKind(mime);
  if (!kind) throw new Error("This format cannot be displayed safely. The backend must return a supported preview format, such as PDF.");
  const maxBytes = kind === "text" ? MAX_TEXT_BYTES : MAX_BINARY_BYTES;
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > maxBytes) throw new Error("This file exceeds the preview size limit.");
  if (!response.body) throw new Error("The preview response is empty.");

  const chunks: BlobPart[] = [];
  const reader = response.body.getReader();
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error("This file exceeds the preview size limit.");
      }
      const chunk = new Uint8Array(value.byteLength);
      chunk.set(value);
      chunks.push(chunk);
    }
  } finally {
    reader.releaseLock();
  }
  if (size === 0) throw new Error("The preview response is empty.");
  const blob = new Blob(chunks, { type: mime });
  if (kind === "text") return { kind, text: await blob.text() };
  if (kind === "pdf" && await blob.slice(0, 5).text() !== "%PDF-") {
    throw new Error("The server did not return a valid PDF preview.");
  }
  return { kind, blob };
}
