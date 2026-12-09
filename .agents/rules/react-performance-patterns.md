---
trigger: always_on
description: React 19 performance, bundle splitting, rendering efficiency, concurrency, SVG quality, and unit test engineering rules.
---

# React 19 Performance, Data Structures & Testing Playbook

## 1. Bundle Splitting & Asset Performance
- **Protect Initial Load Weight**: Heavy libraries (`pdfjs-dist`, `pdf-lib`, `recharts`, `read-excel-file`, `write-excel-file`, `three`) belong strictly inside the views/modals that consume them (or lazy-loaded via `React.lazy` + `Suspense` where helpful). Never import heavyweight binary parsers or 692-question banks into lightweight utility modules unless explicitly needed.
- **No Barrel Re-Export Bloat**: Import directly from concrete module paths (`../utils/scoring`, `../components/QuestionFigureGallery`) rather than creating giant barrel `index.ts` files that defeat tree-shaking, create circular dependencies, or slow Vite builds.
- **Defer Non-Critical Runtime Work**: Defer non-urgent telemetry flushes, analytics syncing, or local backup indexing until idle (`queueMicrotask` / after critical exam UI commit) so button clicks feel instantaneous.
- **SVG Data URL Discipline**:
  - Keep generated block/code SVGs lightweight, deterministic, and pure (`renderBlockStacksToSvgDataUrl`, `renderCodeToExamSheetSvgDataUrl`).
  - Escape every dynamic string via `escapeXml(...)` before interpolation into SVG XML attributes or `<text>` elements.
  - Never modify block SVG geometry without running `src/utils/authenticBlockImageRenderer.test.ts` and `npx tsx --test src/data/*.test.ts` and inspecting a rendered screenshot.

## 2. React 19 Rendering, Hook Hygiene & Algorithmic Efficiency
- **Eliminate Cascading Async Waterfalls**: Fetch independent user profile, system settings, assigned exams, live contests, kudos, and attempt history concurrently (`Promise.all` / `Promise.allSettled`) instead of awaiting them sequentially in series.
- **O(1) Lookups Over Repeated `.find()` / `.filter()` Scans**:
  - When correlating hundreds of questions (`ALL_QUESTIONS_MAP` — `692` items), attempts, or class rosters inside render or scoring paths, build a `Map` or `Set` once (`useMemo`) instead of nesting `.find()` inside `.map()` loops.
  - Combine array passes when filtering, counting, and grouping the same collection in dashboard summaries.
- **Derived State Without Redundant Effects**:
  - Compute filtered lists, weak topics, leaderboard rankings, and completion percentages directly from props/state during render (memoized with `useMemo` when non-trivial) rather than syncing derived values into extra `useState` via `useEffect`.
  - Keep event-driven side effects (submitting an exam, saving settings, playing audio) inside event handlers rather than boolean-flag `useEffect` triggers.
- **Stable Components & Closures**:
  - Never define brand-new React components inside another component's render body (causes complete DOM unmount/remount and destroys input focus on every keystroke).
  - Always use functional state updates (`setState(prev => ...)`) when next state depends on prior state inside async callbacks, intervals, or keyboard shortcuts.
  - Use `useTransition` / `useDeferredValue` when live-filtering hundreds of curriculum items, question banks, or admin student tables so typing stays responsive at 60fps.
  - Store high-frequency mutable values that do not require UI re-renders (e.g., debounced timers, tab-switch timestamps, active `AbortController` refs) in `useRef` rather than `useState`.
- **Immutable Collection Operations**:
  - Never mutate arrays/objects in place (use `[...arr].sort(...)`, `toSorted`, spread/map updates) so React reconciliation and memoization never miss state changes.

## 3. Storage, Offline Queue & Concurrency Safety
- **LocalStorage Schema Safety**:
  - Wrap every `localStorage.getItem` / `setItem` / `removeItem` / `JSON.parse` call in `try/catch` (handles Safari private mode, disabled storage, quota limits, and corrupt payloads).
  - Scope per-user cache/backup keys cleanly by `uid` (e.g. `getAttemptBackupStorageKey(uid)`), version payload shapes cleanly, and never persist plaintext credentials.
- **Out-of-Order Request Protection**:
  - Cancel stale search/fetch requests with `AbortController` or ignore stale responses using a request-sequence check (`if (!active) return;`) whenever filter dependencies change quickly.
- **Idempotent Exam Submissions**:
  - Deduplicate pending exam submissions cleanly by attempt key (`examSubmissionQueue.ts`), keep client submission retry-safe, and update local state optimistically only after preserving durable local backup.

## 4. Code Quality & Modularity Discipline
- **Parameterize Shared Logic**: If two UI cards, SVG blocks, table columns, or exam generators differ only by colors, labels, or thresholds, extract one typed helper or lookup table instead of duplicating branches.
- **Shallow Nesting & Early Returns**: Prefer guard clauses at the top of handlers, validators, and generators so the happy path stays flat and easy to audit.
- **Concise Docstrings & Why-Comments**: Add brief docstrings to exported helpers and domain interfaces; comment *why* a non-obvious clamp, retry backoff, or edge guard exists, never narrating *what* plain syntax does.

## 5. Deterministic Testing Invariants (`tsx --test`)
- **Required Coverage for Logic Changes**: Any new or modified business rule (scoring, grading, queue deduplication, route authorization, date/grade advancement, SVG renderer, guardrail filter, weekly progress report) requires unit tests in `src/utils/<module>.test.ts`.
- **Isolated & Fast Tests**: Keep tests 100% deterministic without live Firebase, network calls, or wall-clock race flakiness (pass explicit reference `Date` parameters into time-sensitive helpers like `resolveCurrentGrade` and `getContestPhase`).
- **Asset & Data Integrity**: Never weaken, skip, or relax existing assertions in `src/data/exams.test.ts`, `src/data/examFigureManifest.test.ts`, or `src/utils/visualAssets.test.ts`. When correcting a proven domain answer-key bug, update both the item explanation and explicit regression assertions together.
