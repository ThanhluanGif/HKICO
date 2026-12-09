---
trigger: always_on
description: Systematic root-cause debugging, HKICO exam-bank data invariants, Cloudflare/Firebase ops troubleshooting, and release discipline.
---

# Systematic Debugging, Data Integrity & Release Ops Playbook

## 1. Root-Cause Debugging Protocol
Never apply speculative "trial-and-error" patches before isolating why a defect occurs:
1. **Reproduce & Observe Exact Evidence**: Capture the exact failing test, stack trace, HTTP status + response headers (`curl -sD -`), console error, or screenshot bounding box first.
2. **Trace End-to-End Call Chain**: Follow inputs from UI event -> service helper -> Worker `/api/*` -> Firestore REST/Admin (`worker/firebaseRestAdmin.ts`) -> persisted document/response before editing.
3. **Fix Root Cause Once**: When a bug stems from a shared renderer (`authenticBlockImageRenderer.ts`), validator (`accountValidation.ts`), or router (`worker/index.ts`), fix it centrally rather than patching one symptom at a single call site.
4. **Lock With Regression Assertion**: Add or strengthen a focused unit test (`tsx --test`) proving the broken behavior now passes before closing the task.

## 2. HKICO Exam Bank, Visuals & Scoring Invariants
- **Strict Bank Counts (`src/data/exams.ts`, `src/data/exams.test.ts`)**:
  - Maintain exact totals unless explicitly expanding the verified exam catalog: `SCRATCH_EXAMS = 12` (`240` questions), `BLOCKLY_EXAMS = 14` (`276` questions), `PYTHON_EXAMS = 9` (`176` questions), `ALL_EXAMS = 35` (`692` questions).
  - Every exam `questionCount` must match `questions.length`, question numbers must remain strictly sequential `1..N`, every `correctAnswer` must exist inside `options`, and `explanationVi` + `commonMistakeVi` must never be empty.
  - Official Scratch (`101–109`) and Python (`201–209`) keys are pinned in `src/data/exams.test.ts`. Never alter those keys unless fixing a verified official-document/logic erratum with explicit regression coverage (as done for Blockly Exam 9 `e9-q5`, `q17`, `q18`, `q20`).
- **Media Manifest Integrity (`src/data/examFigureManifest.ts`, `examFigureManifest.test.ts`)**:
  - Every `figureUrl` and `option.imageUrl` pointing to `/assets/...` must exist on disk under `public/`.
  - Never allow an `optionImage` to bleed into question-level `figureUrls`, and never assign block images to meta-text options like `None of the above` / `All of the above`.
  - Keep generated option texts distinct per question (avoid duplicate identical option labels unless differentiated visually).
- **HKICO Scoring Engine (`src/utils/scoring.ts`, `scoring.test.ts`)**:
  - Preserve subject lookup helpers (`getSubjectByExamId`), HKICO base + right/wrong/blank scoring math (`+2` / `-1` / `0` or exam-configured rules), and leaderboard tie-breakers.

## 3. Cloudflare Workers & Firebase Runtime Troubleshooting
- **Non-Default Firestore Database Binding**:
  - This project targets a named Firestore database (`FIREBASE_DATABASE_ID` in `wrangler.jsonc`), NOT `(default)`. Whenever updating REST URLs in `worker/firebaseRestAdmin.ts` or client Firebase init, always preserve `FIREBASE_DATABASE_ID` cleanly.
- **Asset Cache vs Fresh Bundle Verification**:
  - After running `npx wrangler deploy`, verify the live site is serving the newly built bundle filename from `dist/index.html` (`curl -s https://steamlabtl.online/ | grep -oE 'assets/index-[^"]+\.js'`).
  - Confirm `robots.txt`, `sitemap.xml`, `llms.txt`, `og-image.png`, `/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung` return HTTP `200`, `http://steamlabtl.online/` returns `301` -> `https://`, and random invalid paths return HTTP `404`.
  - If `robots.txt` shows `# BEGIN Cloudflare Managed content` overriding AI Search bots (`Perplexity-User`, `Claude-User`, `ChatGPT-User`), remind the user to disable AI Search blocking in Cloudflare Dashboard (*Security -> Bots / AI Crawl Control*).
- **Firebase Auth & Quota Errors**:
  - Preserve `classifyTeacherAuthLookupError` distinctions (`quota`, `network`, `permission-denied`, `unknown`) so teachers/admins see actionable Vietnamese guidance instead of generic "Login failed" messages.
  - Never switch AI/subagent models silently on `RESOURCE_EXHAUSTED (429)`; report the exact quota message and ask the user how to proceed.

## 4. Browser & Visual Verification Checklist
- When verifying UI changes in a live browser:
  - Check both authenticated role views (`student` / `admin` / `teacher` / `parent` as relevant) and unauthenticated landing (`AuthGateView`).
  - Verify `0` uncaught `console.error` events, `0` unexpected HTTP `4xx`/`5xx` failures, and `0` broken images (`complete && naturalWidth > 0`).
  - Inspect rendered screenshots directly with `read_file` before reporting visual polish complete — catch subtle clipping, ellipsis `...` truncation, overlapped badges, or double-framed SVG containers.
- Respect anti-bot policies strictly: if a third-party inspection site displays a CAPTCHA or human verification challenge, stop immediately and report it to the user without clicking or bypassing it.

## 5. Git & Release Discipline
- Inspect `git status` and staged diff before committing; avoid committing `.DS_Store`, `.wrangler/`, `dist/`, `.env*`, or temporary scratch files.
- Keep commit messages concise and imperative (`feat:`, `fix:`, `style:`, `chore:`), and keep `main` synced cleanly when releasing verified production updates.
