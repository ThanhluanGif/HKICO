# SteamLab TL · HKICO Arena — Project Architecture & Guardrails

## 1. Mission & Stack Overview
- **Product**: SteamLab TL · HKICO Arena (`https://steamlabtl.online/`) — online training, mock exam, live contest, and parent/teacher analytics platform for the **HKICO (Hong Kong International Computational Olympiad)**.
- **Frontend**: React `19.0.1` + TypeScript (`~7.0.2`) + Tailwind CSS v4 (`@tailwindcss/vite`) + Vite `8.3.0`, charting via `recharts`, icons via `lucide-react`, motion via `motion`, spreadsheets via `read-excel-file` / `write-excel-file`, PDF via `pdfjs-dist` / `pdf-lib`.
- **Edge & Backend**: Cloudflare Workers (`worker/index.ts`, `wrangler.jsonc`, compatibility date `2026-12-06`, `nodejs_compat`) + Static Assets (`./dist`) + Firebase Auth & Firestore REST Admin (`worker/firebaseRestAdmin.ts`). Express `server.ts` exists for local Node dev (`npm run dev`).
- **Gemini AI Integration**: `@google/genai` inside `worker/index.ts` for step-by-step HKICO tutor explanations (never revealing exam banks or internal system architecture).

## 2. Canonical Commands & Verification Gate
From `package.json`:
- `npm run lint` -> `tsc --noEmit`
- `npm test` -> `tsx --test src/utils/*.test.ts`
- `npm run lint:rules` -> `eslint firestore.rules`
- `npm run build` -> `vite build` (outputs `./dist` and copies `src/assets/` via Vite plugin)
- `npm run check` -> runs `lint && test && lint:rules && build` sequentially.
- **Exam Data Integrity Tests**: `npx tsx --test src/data/*.test.ts` (checks `exams.test.ts` + `examFigureManifest.test.ts`).
- **Deploy Command**: `npx wrangler deploy` (only run after `npm run check` and `npx tsx --test src/data/*.test.ts` both pass with 0 failures, and only when asked or shipping verified production updates).

## 3. Domain & Curriculum Architecture
### 3.1 Three Olympiad Subjects (`src/types/exam.ts` `SUBJECT_INFO`)
- **`scratch`** (*Lớp 1–4*): `12` exams, `240` questions (`scratchExams_part1.ts`, `scratchExams_part2.ts`, `scratchExams_part3.ts`, `scratchExams_intl.ts`). Focus: stage, coordinates, loops, clones, events, Pen 2D.
- **`blockly`** (*Lớp 5–7*): `14` exams, `276` questions (`exams_part1.ts`, `exams_part2.ts`, `exams_part3.ts`, `blocklyExams_practice.ts`, `blocklyCurriculum.ts`). Focus: math/logic, nested loops, functions, strings, lists, Turtle.
  - Note on Blockly Exam 9 (`e9` in `exams_part3.ts`): `e9-q5` = `'E'` (`4`), `e9-q17` = `'D'` (`2`), `e9-q18` = `'B'` (`≠`), `e9-q20` = `'B'` (`9`), protected by regression tests in `src/data/exams.test.ts`.
- **`python`** (*Lớp 8–12*): `9` exams, `176` questions (`pythonExams_part1.ts`, `pythonExams_part2.ts`, `pythonExams_part3.ts`). Focus: variables, strings, lists, functions, recursion, Python 3 tracing.
- **Total Bank**: `35` exams, `692` verified questions (`src/data/exams.ts` -> `ALL_EXAMS`, `ALL_QUESTIONS_MAP`). Never break sequential numbering or `questionCount` invariants.

### 3.2 User Roles & Account Codes (`src/utils/accountValidation.ts`)
- Four roles: `student` (`HS-*` / `TE-*`), `parent` (`PH-*`), `teacher` (`GV-*`), `superadmin` (`ADMIN`, bootstrapped admin email `nluan5517@gmail.com`).
- Students are scoped to authorized courses (`getAllowedSubjectsForAccount`); grades auto-advance in August (`resolveCurrentGrade`).
- Keep password hashing (`computeStudentProofKey`, `computeVerifierHashBase64`), phone/email validation, and role capability invariants intact in `src/utils/accountValidation.ts` and `worker/firebaseRestAdmin.ts`.

## 4. Module Directory Map
- **UI Components (`src/components/`)**:
  - *Entry & Auth*: `AuthGateView.tsx` (public SteamLab TL showcase + sign-in portal), `TopNav.tsx`, `ErrorBoundary.tsx`.
  - *Student Arena*: `DashboardView.tsx`, `ExamWorkspace.tsx` (exam + live contest + anti-tab-switch + offline queue), `ResultAnalysisView.tsx`, `HistoryView.tsx`, `KnowledgeTrainingView.tsx`, `ChapterJourneyStrip.tsx`, `ProfileView.tsx`.
  - *Visuals & Media*: `BlockVisual.tsx`, `QuestionFigureGallery.tsx`, `QuestionAiExplainModal.tsx`, `QuestionAttachmentPreview.tsx`, `ResilientImage.tsx`, `StudentAvatar.tsx`, `SttlMascot.tsx`, `StreakAndBadgesStrip.tsx`, `RetentionAndClanPanel.tsx`, `StudyDocViewerModal.tsx`.
  - *Parent, Teacher & Admin*: `ParentDashboardView.tsx`, `ParentCompanionPanel.tsx`, `AdminView.tsx`, `SystemGovernancePanel.tsx`, `TeacherExamAssignmentPanel.tsx`, `TeacherKnowledgeRoadmapPanel.tsx`, `TeacherQuestionBankPanel.tsx`, `StudentProgressChart.tsx`, `StudentProgressMatrix.tsx`, `WeeklyQuestPreviewModal.tsx`, `QuestionReportsReviewModal.tsx`, `InteractiveNotificationModal.tsx`.
- **Services (`src/services/`)**: `accountService.ts`, `assignedExamService.ts`, `knowledgeResourceService.ts`, `kudosService.ts`, `questionReportService.ts`, `systemSettingsService.ts`, `teacherQuestionService.ts`.
- **Utilities (`src/utils/`)**: `appRoutes.ts`, `appSettingsUtils.ts`, `attemptBackup.ts`, `authenticBlockImageRenderer.ts`, `chatGuardrails.ts`, `chatMedia.ts`, `chatbotKnowledge.ts`, `documentAudit.ts`, `examMixerAndGenerator.ts`, `examSubmissionQueue.ts`, `excelAccounts.ts`, `firestoreCache.ts`, `knowledgeRoadmapUtils.ts`, `localTutorEngine.ts`, `parentCompanionUtils.ts`, `pdfDocumentImport.ts`, `progressChart.ts`, `scoring.ts`, `seasonProgressLeaderboard.ts`, `spacedReview.ts`, `streakAndBadges.ts`, `studentJourney.ts`, `studyDocAccess.ts`, `subjectReflexGenerators.ts`, `visualAssets.ts`, `weeklyProgressReport.ts`.

## 5. Brand Identity & Authentic Block Visual Rules
- **Palette & Fonts**: Primary navy `#0B2242`, cyan `#0284C7` / `#009BD9`, canvas `#F6F8FB`, pure white cards `#FFFFFF`, slate borders `#E2E8F0`. Display font `Plus Jakarta Sans`, UI body `Be Vietnam Pro`, code/numbers `JetBrains Mono`.
- **Asset Source of Truth**: Always read logos, mascots, and photography from `APP_VISUALS` (`src/utils/visualAssets.ts`), validated by `src/utils/visualAssets.test.ts`.
- **SVG Block Renderer (`src/utils/authenticBlockImageRenderer.ts`)**:
  - `renderBlockStacksToSvgDataUrl` renders edge-to-edge on `#FFFFFF` with subtle `+` crosshair pattern (`#wsgrid`), **zero inner card border (`stroke="#CBD5E1"`)** and **zero hint/caption text inside the SVG**.
  - Blockly nested/value blocks (`str`, `var` outside `variables`, `num` outside `math`, `block` non-boolean) use genuine Blockly left puzzle connector tabs (`buildBlocklyTabValuePath`), top 1px bevel highlight, frosted translucent pills (`rgba(255,255,255,0.74)`–`0.8`), and flanking white curly quotes `“ ”` around `#D5EBE2` string pills.
  - `renderCodeToExamSheetSvgDataUrl` omits outer card border strokes so `QuestionFigureGallery.tsx` provides the single crisp frame.
- **Figure Gallery (`src/components/QuestionFigureGallery.tsx`)**: When all `validPdfFigures` start with `data:image/svg+xml` (`isGeneratedSvg`), hide the redundant `"Ảnh dựng nét"` toggle button.

## 6. Routing, SEO, Compliance & Edge Worker Rules
- **Cloudflare Assets + Worker Routing (`wrangler.jsonc`, `worker/index.ts`)**:
  - `not_found_handling: "none"` with `run_worker_first: true` so Worker controls security headers, HTTP->HTTPS `301` redirect, static HTML routes, SPA fallback, and genuine HTTP `404`.
  - Valid SPA paths in `src/utils/appRoutes.ts` (`VALID_SPA_PATHS`): `/`, `/exams`, `/practice`, `/knowledge`, `/history`, `/profile`, `/admin`, `/teacher`, `/login`.
  - Static info & legal HTML routes mapped in `worker/index.ts` (`STATIC_HTML_ROUTES`): `/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung`.
  - Any unknown path without static match or valid SPA route returns real **HTTP `404`** (`buildNotFoundHtmlResponse`) with `X-Robots-Tag: noindex, nofollow`.
- **SEO & Trust Files (`public/` & `index.html`)**:
  - Keep `<title>` between 10–70 chars, `<link rel="canonical">`, Open Graph `og:image` (`1200×630` `/og-image.png`), JSON-LD (`EducationalOrganization` + `WebSite`), pre-rendered semantic HTML shell inside `<div id="root">`, `public/robots.txt`, `public/sitemap.xml`, and plain-text `public/llms.txt`.
  - Keep visible contact (`nluan5517@gmail.com`, `/lien-he`) and footer legal links (`/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung`) accessible from the homepage both pre-JS (`index.html`) and in React (`AuthGateView.tsx`).
- **Firestore Security Rules (`firestore.rules`)**: Never author or modify `firestore.rules` directly in the main agent — always delegate rules changes to `firestore-rules-author`.
