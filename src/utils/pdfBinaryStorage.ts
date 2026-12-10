/**
 * Deterministic binary chunking helpers for storing & reading full multi-page
 * protected PDFs inside Firestore subcollections (`knowledge_resources/{id}/pdf_chunks`).
 *
 * Each raw chunk is capped at 450 KiB (~600 KiB Base64), staying comfortably
 * below Firestore's 1 MiB document ceiling and Security Rules limits.
 */

export const FIRESTORE_PDF_PREFIX = 'firestore-pdf://';
export const PDF_CHUNK_RAW_BYTES = 450 * 1024; // 460,800 bytes -> 614,400 chars base64
export const MAX_STORED_PDF_BYTES = 10 * 1024 * 1024; // 10 MiB max
export const MAX_PDF_CHUNKS = 24;

export interface StoredPdfChunk {
  index: number;
  data: string;
  sizeBytes: number;
}

const PDF_HEADER_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

export function buildFirestorePdfRef(resourceId: string): string {
  const clean = resourceId.trim().replace(/^\/+/, '');
  return `${FIRESTORE_PDF_PREFIX}${clean}`;
}

export function parseFirestorePdfRef(url: string): string | null {
  const trimmed = String(url ?? '').trim();
  if (!trimmed.startsWith(FIRESTORE_PDF_PREFIX)) return null;
  const id = trimmed.slice(FIRESTORE_PDF_PREFIX.length).trim();
  if (!id || !/^[A-Za-z0-9_-]{3,128}$/.test(id)) return null;
  return id;
}

export function hasValidPdfSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PDF_HEADER_BYTES.length) return false;
  // Allow tiny leading BOM/whitespace within first 16 bytes (some PDF generators emit whitespace)
  const searchLimit = Math.min(16, bytes.byteLength - PDF_HEADER_BYTES.length);
  for (let offset = 0; offset <= searchLimit; offset += 1) {
    let matched = true;
    for (let i = 0; i < PDF_HEADER_BYTES.length; i += 1) {
      if (bytes[offset + i] !== PDF_HEADER_BYTES[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/\s+/g, '');
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(clean, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function formatPdfChunkDocId(index: number): string {
  return `chunk_${String(index).padStart(4, '0')}`;
}

export function splitPdfBytesIntoChunks(
  bytes: Uint8Array
):
  | { ok: true; chunks: StoredPdfChunk[]; totalBytes: number }
  | { ok: false; errorVi: string } {
  if (!bytes || bytes.byteLength === 0) {
    return { ok: false, errorVi: 'Tệp PDF rỗng, không thể tải lên.' };
  }
  if (bytes.byteLength > MAX_STORED_PDF_BYTES) {
    return {
      ok: false,
      errorVi: `Tệp PDF vượt quá giới hạn lưu trữ trực tiếp (${Math.round(
        MAX_STORED_PDF_BYTES / (1024 * 1024)
      )}MB). Vui lòng nén PDF nhỏ hơn rồi thử lại.`,
    };
  }
  if (!hasValidPdfSignature(bytes)) {
    return {
      ok: false,
      errorVi: 'Tệp chọn không đúng định dạng PDF hợp lệ (thiếu chữ ký %PDF-).',
    };
  }

  const chunks: StoredPdfChunk[] = [];
  for (let offset = 0, index = 0; offset < bytes.byteLength; offset += PDF_CHUNK_RAW_BYTES, index += 1) {
    if (index >= MAX_PDF_CHUNKS) {
      return {
        ok: false,
        errorVi: 'Tệp PDF quá lớn vượt số phân mảnh tối đa cho phép.',
      };
    }
    const slice = bytes.subarray(offset, Math.min(offset + PDF_CHUNK_RAW_BYTES, bytes.byteLength));
    chunks.push({
      index,
      data: uint8ArrayToBase64(slice),
      sizeBytes: slice.byteLength,
    });
  }

  return { ok: true, chunks, totalBytes: bytes.byteLength };
}

export function reassemblePdfChunksToBytes(
  chunks: Array<{ index: number; data: string }>
):
  | { ok: true; bytes: Uint8Array }
  | { ok: false; errorVi: string } {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return { ok: false, errorVi: 'Không tìm thấy dữ liệu PDF gốc trong thư viện.' };
  }

  const sorted = [...chunks].sort((a, b) => a.index - b.index);
  const decodedParts: Uint8Array[] = [];
  let totalLength = 0;

  for (let expected = 0; expected < sorted.length; expected += 1) {
    const chunk = sorted[expected];
    if (chunk.index !== expected) {
      return {
        ok: false,
        errorVi: `Dữ liệu PDF bị thiếu phân mảnh số ${expected + 1}. Vui lòng tải lại tài liệu.`,
      };
    }
    if (typeof chunk.data !== 'string' || !chunk.data.trim()) {
      return {
        ok: false,
        errorVi: `Phân mảnh PDF số ${expected + 1} bị hỏng hoặc rỗng.`,
      };
    }
    const part = base64ToUint8Array(chunk.data);
    decodedParts.push(part);
    totalLength += part.byteLength;
  }

  const merged = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of decodedParts) {
    merged.set(part, cursor);
    cursor += part.byteLength;
  }

  return { ok: true, bytes: merged };
}

export function sanitizeVisionPageImages(
  rawImages: unknown,
  maxImages = 4,
  maxSingleDataUrlChars = 260_000
): Array<{ mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64Data: string }> {
  if (!Array.isArray(rawImages)) return [];
  const results: Array<{ mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64Data: string }> =
    [];
  for (const entry of rawImages) {
    if (results.length >= maxImages) break;
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (trimmed.length === 0 || trimmed.length > maxSingleDataUrlChars) continue;
    const match = trimmed.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]{16,})$/i);
    if (!match) continue;
    const mime = match[1].toLowerCase() as 'image/jpeg' | 'image/png' | 'image/webp';
    results.push({ mimeType: mime, base64Data: match[2] });
  }
  return results;
}
