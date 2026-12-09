---
trigger: always_on
description: WCAG 2.2 AA accessibility, ARIA widget contracts, OKLCH color precision, SVG geometry, and safe Excel/PDF handling rules.
---

# Accessibility, Color Systems, SVG & Document Handling Handbook

## 1. WCAG 2.2 AA & Interactive ARIA Contracts
### 1.1 Landmarks, Headings & Reading Order
- Every page contains a single semantic `<header>`, primary `<main>`, optional `<nav aria-label="...">`, and `<footer>`.
- Maintain strict heading hierarchy (`h1` -> `h2` -> `h3`) without skipping levels just to resize text; use utility font-size classes on semantic headings instead.
- Visual Flexbox/Grid order (`order-*`, `flex-row-reverse`) must match DOM source order so keyboard `Tab` progression never jumps unexpectedly across the screen.

### 1.2 Dialogs, Popovers & Exam Lightboxes
- Modal containers carry `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing to the modal title.
- On open: move focus to the modal's primary close/input control (`initialFocus`); on close: return focus to the element that opened it.
- Always bind `Escape` on `window` (cleaned up on unmount) to dismiss overlays safely.
- When locking body scroll for modals, restore original `document.body.style.overflow` cleanly in effect cleanup so navigation never strands the page unscrollable.

### 1.3 Tabs, Radiogroups & Data Tables
- **Tabs (`TopNav`, subject switchers, Admin sub-tabs)**: `role="tablist"` container with `role="tab"`, `aria-selected`, and `aria-controls` linking to `role="tabpanel"` when tabbed panes toggle in place.
- **Exam Option Selector (`ExamWorkspace`)**: `role="radiogroup"` with descriptive `aria-label`, option buttons exposing `role="radio"` + `aria-checked`, clear active focus ring (`focus-visible:ring-2 focus-visible:ring-blue-500`), and keyboard navigation (`A`–`E`, arrow keys) guarded when typing inside text inputs (`tagName !== 'INPUT' && tagName !== 'TEXTAREA'`).
- **Tables & Matrices (`StudentProgressMatrix`, Leaderboards)**: Use real `<table>`, `<thead>`, `<th scope="col">`, and `<th scope="row">` for tabular data; wrap horizontally scrollable tables in an accessible scroll container (`overflow-x-auto`) with clear sticky first column styling on narrow screens.

### 1.4 Live Announcements, Zoom & Reduced Motion
- Use `aria-live="polite"` for non-urgent status updates (filter count changed, answer saved, autosave synced) and `role="alert"` (`aria-live="assertive"`) only for blocking submission or auth errors.
- Verify layouts cleanly at **200% browser zoom** and `375px` viewport width without overlapping sticky bars or clipped buttons.
- Disable non-essential transitions and smooth scrolling under `@media (prefers-reduced-motion: reduce)`.

## 2. OKLCH Color Precision & Semantic Token Pairing
- **Neutral Tints**: Prefer slightly cool slate neutrals (`#F6F8FB` canvas, `#FFFFFF` card, `#0B2242` navy ink, `#475569` muted label) paired uniformly so surfaces feel cohesive rather than muddy `#808080` gray.
- **Ink-on-Tint Rule**: Every tinted status pill (`bg-sky-50`, `bg-emerald-50`, `bg-amber-50`, `bg-rose-50`) pairs with dark `700`/`800`-level text (`text-sky-800`, `text-emerald-800`, `text-amber-800`, `text-rose-800`) and a `200`-level border (`border-sky-200`) to guarantee `>= 4.5:1` contrast.
- **Focus Ring Visibility**: Interactive focus rings must achieve `>= 3:1` contrast against both the inner control and outer surface (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600`).
- **Chart Palette Discipline**: Keep simultaneous chart series <= 5 distinguishable hues (`#0B2242`, `#0284C7`, `#10B981`, `#F59E0B`, `#EF4444`) and add dashed patterns or direct point labels where adjacent lines overlap.

## 3. Authentic Blockly, Scratch & Code SVG Engineering
- **Clean Canvas Presentation**:
  - Render block diagrams directly on `#FFFFFF` with subtle `+` workspace crosshair grid (`18×18px`) edge-to-edge — never surround blocks with an extra nested card border or leak question hints/explanations inside `<text>` captions.
  - Size SVG `viewBox` tightly to measured block bounds (`pad = 14px`) plus small notch clearance (`+6px` height) so blocks remain large, balanced, and unclipped inside `<img>`.
- **Interlocking Blockly Geometry**:
  - Non-boolean inline value/reporter blocks (`!isScratch && (isNested || shape === 'reporter')`) use genuine left male puzzle connector tabs (`buildBlocklyTabValuePath`) with subtle 1px top white bevel highlight (`rgba(255,255,255,0.34)`).
  - Reserve `TAB_GAP = 6px` before puzzle-tabbed inline children in both `measureParts` and `renderRowPartsSvg` so the `-7.4px` left ear cleanly bridges the parent-child boundary without colliding with adjacent label text.
  - Render inline Blockly strings (`part.type === 'str'`) as `#5BA58C` blocks with white curly quotes `“ ”` flanking `#D5EBE2` dark-text pills; render inline variables outside `variables` blocks as `#A55B80` puzzle blocks; render inline numbers outside `math` blocks as `#5B67A5` puzzle blocks; render dropdowns as frosted translucent pills (`rgba(255,255,255,0.74)`) with dark readable text (`#1E293B`) and crisp down-caret.
- **XML & URL Safety**: Always pass dynamic code/labels through `escapeXml(...)` (`&`, `<`, `>`, `"`, `'`) and avoid conflicting SVG gradient/pattern IDs when multiple SVG `<img>` data URLs appear on the same screen (each `<img src="data:image/svg+xml,...">` runs in an isolated document context).

## 4. Excel, CSV, PDF & Uploaded Media Safety
- **Spreadsheet Import/Export (`src/utils/excelAccounts.ts`, `read-excel-file`, `write-excel-file`)**:
  - Header matching must tolerate accented Vietnamese, unaccented variations, extra whitespace, and case differences.
  - **CSV/Excel Formula Injection Guard**: Prefix exported user-controlled string cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading apostrophe `'` if exported as raw text/CSV so spreadsheets never execute malicious formulas.
  - Reject rows missing required fields (`studentCode` / `name` / `grade`), show exact row numbers (`Dòng 4: ...`) in Vietnamese errors, and check duplicate codes across both existing DB records and within the same uploaded file.
- **PDF Rendering & Import (`StudyDocViewerModal.tsx`, `pdfjs-dist`, `pdfDocumentImport.ts`)**:
  - Bound rendered canvas resolution/DPR sensibly to avoid mobile browser OOM crashes on large multi-page PDFs.
  - Cancel pending `pdfjs-dist` render tasks (`renderTask.cancel()`) and destroy loaded `PDFDocumentProxy` instances on modal close or page switch.
- **Chat & Teacher Image/Audio Uploads (`chatMedia.ts`)**:
  - Enforce strict MIME type allowlists (`image/png`, `image/jpeg`, `image/webp`, `audio/*`), byte size ceilings, and client-side image compression before uploading or persisting Base64 Data URLs.
