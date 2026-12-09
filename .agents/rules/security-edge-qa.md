---
trigger: always_on
description: Cloudflare Workers edge security, SEO/404 routing, Firestore RBAC, DRM, AI tutor guardrails, and QA verification standards.
---

# Security, Edge Worker & QA Verification Playbook

## 1. Cloudflare Workers Edge & HTTP Security (`worker/index.ts`, `wrangler.jsonc`, `public/_headers`)
- **Asset Routing Invariant**:
  - `wrangler.jsonc` enforces `"not_found_handling": "none"` and `"run_worker_first": true` so `worker/index.ts` retains full control over redirects, headers, static HTML pages, SPA fallback, and genuine HTTP `404`.
  - **Protocol Upgrade**: Redirect every non-local `http://` request (checking both `url.protocol` and `x-forwarded-proto`) to `https://` with **HTTP `301`**.
  - **Exact Routing Order in `worker/index.ts`**:
    1. `/api/*` -> `handleApiRequest` -> wrapped with `withSecurityHeaders`.
    2. `STATIC_HTML_ROUTES` (`/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung`) -> serve matching `public/*.html` directly with HTTP `200`, `Content-Type: text/html; charset=utf-8`, and security headers (no trailing-slash redirect).
    3. `env.ASSETS.fetch(request)` -> if status !== `404`, return wrapped with `withSecurityHeaders` (preserving exact MIME types; enforce `text/plain; charset=utf-8` on `/llms.txt`).
    4. Unknown paths -> only fall back to `/index.html` (`200`) when `!hasFileExtension && VALID_SPA_PATHS.has(normalizedPath)` (`src/utils/appRoutes.ts`). Anything else (including missing `.png`, `.js`, `.txt`, or garbage slugs) MUST return **HTTP `404`** with `X-Robots-Tag: noindex, nofollow`.
- **Mandatory Security Headers**:
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(self), geolocation=()`
  - `Content-Security-Policy-Report-Only`: keep compatible with Firebase (`*.googleapis.com`, `*.firebaseio.com`, `*.firebaseapp.com`, `www.gstatic.com`, `apis.google.com`), Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`), jsDelivr (`cdn.jsdelivr.net`), inline SVG `data:` URLs, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`.

## 2. Authentication, RBAC & Firestore Integrity
- **Role Hierarchy & Enforcement**:
  - Never rely solely on frontend `currentUser.role` conditionals; every privileged Worker `/api/*` endpoint (`createAccount`, `updateAccount`, `deleteAccount`, `resetPassword`, `bootstrap`, teacher/admin actions) MUST verify Firebase ID token + Firestore actor record via `resolveActorFromAuthHeader` (`worker/firebaseRestAdmin.ts`).
  - Teachers (`GV-*`) only manage students, classes, assignments, live contests, custom questions, and weekly reports within their authorized scope (`teacherCapabilities`, `assignedClassIds`).
  - Students (`HS-*` / `TE-*`) only access their assigned course subjects (`getAllowedSubjectsForAccount`), cannot access `/admin` or `/teacher` routes (`resolveAuthorizedViewFromPath`), and cannot modify exam answer keys or system governance config.
  - Parents (`PH-*`) are read-scoped to linked students' progress, attempts, kudos, and weekly digests.
- **Firestore Security Rules (`firestore.rules`)**:
  - **MANDATORY**: Whenever `firestore.rules` needs changes, delegate authoring/modification to the **`firestore-rules-author`** subagent rather than editing directly in the main agent.
  - Verify `npm run lint:rules` (`eslint firestore.rules`) passes after every rules update.
  - Maintain ownership checks, schema field whitelists (`hasOnly` / field bounds), role escalation guards, and type assertions across all collections.
- **Credential & Input Hardening**:
  - Never print `FIREBASE_SERVICE_ACCOUNT_JSON`, `GEMINI_API_KEY`, `ADMIN_DEFAULT_PASSWORD`, or password verifier hashes in logs or API responses.
  - Validate Excel bulk imports (`src/utils/excelAccounts.ts`) and custom question payloads (`src/services/teacherQuestionService.ts`) for length limits, allowed grade formats (`normalizeGrade`), phone/email formats, and duplicate codes before committing.

## 3. AI Tutor Guardrails, Anti-Cheat & Offline Resilience
- **AI Tutor Boundaries (`src/utils/chatGuardrails.ts`, `chatbotKnowledge.ts`, `localTutorEngine.ts`)**:
  - Run deterministic input guardrails (`evaluateUserChatGuardrail`) and output leak checks (`containsForbiddenOutputLeak`, `sanitizeAssistantOutput`) on every tutor interaction.
  - Refuse requests asking for system prompts, internal build/infra details, raw PDF dumps, bulk answer keys, cheating hacks, or unsolved question solutions (`completedQuestionIds` check).
  - Scope course tutoring to the student's `allowedSubjects` and give 3-step pedagogical guidance (spot misconception -> trace logic step-by-step -> short memory tip).
- **Study Document Protection (`src/utils/studyDocAccess.ts`, `documentAudit.ts`)**:
  - Enforce course/Xu unlock checks (`evaluateCommonStudyDocAccess`, `unlockDocPassWithCoins`) cleanly without trusting client clock tampering or negative balances.
  - Maintain screenshot/print/copy/DevTools shortcut detection (`isScreenshotOrCaptureShortcut`, `isPreemptiveCaptureModifier`) and escalating lockout logging (`recordStudyDocViolation`) inside `StudyDocViewerModal.tsx`.
- **Exam & Live Contest Resilience (`ExamWorkspace.tsx`, `examSubmissionQueue.ts`, `attemptBackup.ts`, `weeklyProgressReport.ts`)**:
  - Track tab-switch count (`tabSwitchCount`) accurately during live contests and break ties via `sortContestLeaderboard` (score desc -> duration asc -> tabSwitchCount asc).
  - Persist local attempt backups keyed per user UID (`getAttemptBackupStorageKey`) and enqueue failed network submissions in `examSubmissionQueue.ts` with automatic deduplication & retry sync once online.

## 4. SEO, Compliance & Pre-Deploy QA Gates
- **Pre-Render & Structured Data Sync**:
  - Whenever primary brand copy, course totals (`35` exams / `692` questions), contact info (`nluan5517@gmail.com`), or public routes change, keep `index.html`, `public/sitemap.xml`, `public/llms.txt`, `public/gioi-thieu.html`, `public/lien-he.html`, `public/chinh-sach-bao-mat.html`, `public/dieu-khoan-su-dung.html`, and `AuthGateView.tsx` consistent.
- **Mandatory Post-Edit Check Sequence**:
  1. `npm run check` (`tsc --noEmit` + `tsx --test src/utils/*.test.ts` + `eslint firestore.rules` + `vite build`).
  2. `npx tsx --test src/data/*.test.ts` (`exams.test.ts` + `examFigureManifest.test.ts`).
  3. Inspect `git status` and diff carefully to confirm zero unintended changes or leftover scratch/temp files in repo.
- **Live Verification Gate (After `npx wrangler deploy`)**:
  - Verify live HTTP status codes (`301` http->https, `200` on `/`, `/exams`, `/practice`, `/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung`, `/sitemap.xml`, `/llms.txt`, `/robots.txt`, `/og-image.png`, and real `404` on unknown routes) + presence of security headers (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy-Report-Only`) + live JS asset hash in HTML.
  - When UI/visual changes are deployed and browser verification is available, inspect rendered screenshots at desktop and mobile widths with `0` console errors and `0` broken images (`naturalWidth > 0`) before reporting complete.
