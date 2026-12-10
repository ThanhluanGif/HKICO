import { MAX_RESOURCE_IMAGE_DATA_URL_LENGTH } from './knowledgeRoadmapUtils';

export interface ExtractedPdfStudyResult {
  text: string;
  pageCount: number;
  previewDataUrl?: string;
  /** Up to 4 compressed JPEG data URLs of key content pages for Gemini Vision Quiz generation */
  samplePageImages: string[];
}

/**
 * Extracts text (up to maxChars), Page-1 preview thumbnail, and up to 4 sample content page
 * JPEGs (for multimodal Gemini Vision quiz synthesis on visual Blockly/Scratch PDFs).
 */
export async function extractPdfStudyContent(
  file: File,
  maxChars = 11_800
): Promise<ExtractedPdfStudyResult> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const maxPagesToRead = Math.min(pageCount, 24);
  const parts: string[] = [];
  let charTotal = 0;

  for (let p = 1; p <= maxPagesToRead; p += 1) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    const pageLines = textContent.items
      .map((item) => ('str' in item && typeof item.str === 'string' ? item.str : ''))
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (pageLines) {
      const chunk = `[Trang ${p}] ${pageLines}`;
      parts.push(chunk);
      charTotal += chunk.length;
      if (charTotal >= maxChars) break;
    }
  }

  // Render Page-1 preview thumbnail + up to 4 evenly sampled content pages for Vision AI
  let previewDataUrl: string | undefined;
  const samplePageImages: string[] = [];

  if (typeof document !== 'undefined' && pageCount >= 1) {
    const renderPageToJpeg = async (
      pageNum: number,
      targetWidth: number,
      maxCharsAllowed: number
    ): Promise<string | undefined> => {
      try {
        const targetPage = await pdf.getPage(pageNum);
        const baseViewport = targetPage.getViewport({ scale: 1 });
        const targetScale = Math.min(1.5, Math.max(0.55, targetWidth / Math.max(1, baseViewport.width)));
        const viewport = targetPage.getViewport({ scale: targetScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;
        await targetPage.render({ canvasContext: ctx, viewport, canvas }).promise;
        for (const quality of [0.74, 0.56, 0.42]) {
          const candidate = canvas.toDataURL('image/jpeg', quality);
          if (candidate.length <= maxCharsAllowed) {
            return candidate;
          }
        }
      } catch {
        // Non-fatal
      }
      return undefined;
    };

    previewDataUrl = await renderPageToJpeg(1, 860, MAX_RESOURCE_IMAGE_DATA_URL_LENGTH);

    // Pick up to 4 representative content pages (skip cover page 1 when multi-page so AI sees real questions)
    const samplePages: number[] = [];
    if (pageCount === 1) {
      samplePages.push(1);
    } else if (pageCount <= 5) {
      for (let p = 2; p <= pageCount; p += 1) samplePages.push(p);
    } else {
      const step = Math.max(1, Math.floor((pageCount - 1) / 4));
      for (let p = 2; p <= pageCount && samplePages.length < 4; p += step) {
        samplePages.push(p);
      }
    }

    for (const pNum of samplePages) {
      const img = await renderPageToJpeg(pNum, 920, 210_000);
      if (img) samplePageImages.push(img);
    }
  }

  try {
    await loadingTask.destroy();
  } catch {
    // Ignore destroy errors
  }

  return {
    text: parts.join('\n\n').slice(0, maxChars).trim(),
    pageCount,
    previewDataUrl,
    samplePageImages,
  };
}

/**
 * Extracts text and up to 4 JPEG sample page images strictly within `[startPage..endPage]`
 * from raw PDF bytes so batch splitting (e.g. 100 Qs -> 5 exams x 20 Qs) reads the exact slice.
 */
export async function extractPdfRangeForQuiz(params: {
  pdfBytes: Uint8Array;
  startPage: number;
  endPage: number;
  maxChars?: number;
}): Promise<{ text: string; pageCount: number; samplePageImages: string[] }> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
  }

  // Copy bytes because pdfjs transfers/detaches the underlying ArrayBuffer into its worker
  const safeCopy = new Uint8Array(params.pdfBytes);
  const loadingTask = pdfjsLib.getDocument({ data: safeCopy });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const from = Math.max(1, Math.min(pageCount, Math.round(params.startPage || 1)));
  const to = Math.max(from, Math.min(pageCount, Math.round(params.endPage || pageCount)));
  const maxChars = Math.max(1000, params.maxChars ?? 11_800);

  const parts: string[] = [];
  let charTotal = 0;

  for (let p = from; p <= to; p += 1) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    const pageLines = textContent.items
      .map((item) => ('str' in item && typeof item.str === 'string' ? item.str : ''))
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (pageLines) {
      const chunk = `[Trang ${p}] ${pageLines}`;
      parts.push(chunk);
      charTotal += chunk.length;
      if (charTotal >= maxChars) break;
    }
  }

  const samplePageImages: string[] = [];
  if (typeof document !== 'undefined') {
    const span = to - from + 1;
    const samplePages: number[] = [];
    if (span <= 4) {
      for (let p = from; p <= to; p += 1) samplePages.push(p);
    } else {
      const step = Math.max(1, Math.floor(span / 4));
      for (let p = from; p <= to && samplePages.length < 4; p += step) {
        samplePages.push(p);
      }
    }

    for (const pNum of samplePages) {
      try {
        const targetPage = await pdf.getPage(pNum);
        const baseViewport = targetPage.getViewport({ scale: 1 });
        const targetScale = Math.min(1.4, Math.max(0.55, 900 / Math.max(1, baseViewport.width)));
        const viewport = targetPage.getViewport({ scale: targetScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await targetPage.render({ canvasContext: ctx, viewport, canvas }).promise;
        for (const quality of [0.72, 0.54, 0.4]) {
          const candidate = canvas.toDataURL('image/jpeg', quality);
          if (candidate.length <= 210_000) {
            samplePageImages.push(candidate);
            break;
          }
        }
      } catch {
        // Non-fatal
      }
    }
  }

  try {
    await loadingTask.destroy();
  } catch {
    // Ignore destroy errors
  }

  return {
    text: parts.join('\n\n').slice(0, maxChars).trim(),
    pageCount,
    samplePageImages,
  };
}
