import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildFirestorePdfRef,
  formatPdfChunkDocId,
  hasValidPdfSignature,
  MAX_STORED_PDF_BYTES,
  parseFirestorePdfRef,
  PDF_CHUNK_RAW_BYTES,
  reassemblePdfChunksToBytes,
  sanitizeVisionPageImages,
  splitPdfBytesIntoChunks,
} from './pdfBinaryStorage';

function makeFakePdfBytes(totalLength: number): Uint8Array {
  const bytes = new Uint8Array(totalLength);
  const header = new TextEncoder().encode('%PDF-1.4\n%HKICO_TEST\n');
  bytes.set(header, 0);
  for (let i = header.length; i < totalLength; i += 1) {
    bytes[i] = (i * 31 + 17) & 0xff;
  }
  return bytes;
}

describe('pdfBinaryStorage', () => {
  it('builds and parses firestore-pdf:// references strictly', () => {
    const ref = buildFirestorePdfRef('kr_1796873_abc99');
    assert.equal(ref, 'firestore-pdf://kr_1796873_abc99');
    assert.equal(parseFirestorePdfRef(ref), 'kr_1796873_abc99');
    assert.equal(parseFirestorePdfRef('/assets/study-docs/hkico-blockly-on-tap.pdf'), null);
    assert.equal(parseFirestorePdfRef('firestore-pdf://../etc/passwd'), null);
    assert.equal(parseFirestorePdfRef('firestore-pdf://'), null);
  });

  it('splits multi-chunk PDF bytes and reassembles byte-for-byte identically even when out of order', () => {
    const size = PDF_CHUNK_RAW_BYTES * 2 + 12_345;
    const original = makeFakePdfBytes(size);
    assert.equal(hasValidPdfSignature(original), true);

    const split = splitPdfBytesIntoChunks(original);
    assert.equal(split.ok, true);
    if (!split.ok) return;

    assert.equal(split.chunks.length, 3);
    assert.equal(split.totalBytes, size);
    assert.equal(formatPdfChunkDocId(0), 'chunk_0000');
    assert.equal(formatPdfChunkDocId(12), 'chunk_0012');

    for (const chunk of split.chunks) {
      assert.ok(chunk.data.length <= 700_000, 'Chunk base64 must stay under Firestore rule ceiling');
    }

    // Shuffle chunk order to prove deterministic reassembly
    const reassembled = reassemblePdfChunksToBytes([
      split.chunks[2],
      split.chunks[0],
      split.chunks[1],
    ]);
    assert.equal(reassembled.ok, true);
    if (!reassembled.ok) return;

    assert.equal(reassembled.bytes.byteLength, original.byteLength);
    assert.deepEqual(reassembled.bytes, original);
  });

  it('rejects empty, oversized, or non-PDF binary buffers and missing chunk indices', () => {
    const emptyRes = splitPdfBytesIntoChunks(new Uint8Array(0));
    assert.equal(emptyRes.ok, false);

    const notPdf = new TextEncoder().encode('<html>not a pdf file</html>');
    assert.equal(hasValidPdfSignature(notPdf), false);
    assert.equal(splitPdfBytesIntoChunks(notPdf).ok, false);

    const huge = makeFakePdfBytes(MAX_STORED_PDF_BYTES + 16);
    assert.equal(splitPdfBytesIntoChunks(huge).ok, false);

    const gapRes = reassemblePdfChunksToBytes([
      { index: 0, data: 'JVBERi0xLjQ=' },
      { index: 2, data: 'JVBERi0xLjQ=' },
    ]);
    assert.equal(gapRes.ok, false);
  });

  it('sanitizes multimodal Vision page images safely', () => {
    const validJpeg = `data:image/jpeg;base64,${'A'.repeat(64)}`;
    const validPng = `data:image/png;base64,${'B'.repeat(64)}`;
    const invalidSvg = `data:image/svg+xml;base64,${'C'.repeat(64)}`;
    const tooLarge = `data:image/jpeg;base64,${'D'.repeat(300_000)}`;

    const cleaned = sanitizeVisionPageImages(
      [validJpeg, invalidSvg, tooLarge, validPng, validJpeg, validJpeg, validJpeg],
      3,
      200_000
    );
    assert.equal(cleaned.length, 3);
    assert.equal(cleaned[0].mimeType, 'image/jpeg');
    assert.equal(cleaned[1].mimeType, 'image/png');
    assert.equal(cleaned[2].mimeType, 'image/jpeg');
  });
});
