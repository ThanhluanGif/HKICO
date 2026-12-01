import { MAX_RESOURCE_IMAGE_DATA_URL_LENGTH } from './knowledgeRoadmapUtils';

export interface ExtractedPdfStudyResult {
  text: string;
  pageCount: number;
  previewDataUrl?: string;
}

/**
 * Extracts text (up to maxChars) and an optional compressed Page-1 preview image
 * from a teacher-uploaded PDF handout or exam paper inside the browser.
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
  const maxPagesToRead = Math.min(pageCount, 20);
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

  // Try capturing a lightweight Page-1 thumbnail when running inside a browser DOM
  let previewDataUrl: string | undefined;
  if (typeof document !== 'undefined' && pageCount >= 1) {
    try {
      const firstPage = await pdf.getPage(1);
      const baseViewport = firstPage.getViewport({ scale: 1 });
      const targetScale = Math.min(1.5, Math.max(0.6, 860 / Math.max(1, baseViewport.width)));
      const viewport = firstPage.getViewport({ scale: targetScale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await firstPage.render({ canvasContext: ctx, viewport, canvas }).promise;
        for (const quality of [0.76, 0.58, 0.42]) {
          const candidate = canvas.toDataURL('image/jpeg', quality);
          if (candidate.length <= MAX_RESOURCE_IMAGE_DATA_URL_LENGTH) {
            previewDataUrl = candidate;
            break;
          }
        }
      }
    } catch {
      // Non-fatal: PDF text still succeeds even if thumbnail render fails
    }
  }

  return {
    text: parts.join('\n\n').slice(0, maxChars).trim(),
    pageCount,
    previewDataUrl,
  };
}
