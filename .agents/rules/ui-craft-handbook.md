---
trigger: always_on
description: Actionable UI design-engineering, Tailwind CSS v4, typography, motion, accessibility, and anti-slop component standards.
---

# UI Craft & Design-Engineering Handbook

## 1. Visual Hierarchy, Layout & Surface Rules
- **Single Primary Focus Per Screen**: Every screen has one unambiguous primary action (`Thi thử`, `Đăng nhập`, `Lưu & nộp bài`, `Giao bài`). Secondary controls sit visually recessed via outline/ghost styling (`border-slate-200 bg-white text-slate-700`) rather than competing solid fills.
- **Surface Elevation Ladder**:
  1. **Canvas**: `#F6F8FB` (`bg-[#F6F8FB]`) — calm low-contrast neutral page backdrop.
  2. **Primary Card**: `#FFFFFF` with crisp hairline border (`border border-slate-200/90`) and subtle whisper shadow (`shadow-[0_1px_3px_rgba(15,23,42,0.04)]`).
  3. **Hero / Brand Anchor**: `#0B2242` navy gradient (`from-[#0B2242] via-[#0F315E] to-[#13427A]`) paired with high-contrast `#FFFFFF` headline and `#7DD3FC` / `#38BDF8` sky accents.
  4. **Elevated Interactive Panel / Modal**: `rounded-2xl` or `rounded-3xl`, crisp border + `shadow-[0_12px_36px_-12px_rgba(11,34,66,0.18)]`, backdrop `bg-slate-950/50 backdrop-blur-xs`.
- **No Nested Double Borders**: Never wrap a bordered SVG card inside another bordered rounded box with redundant padding/headers; keep one clean outer frame per visual group.
- **Concentric Corner Math**: Match outer card radius to inner elements (`outerRadius = innerRadius + innerPadding`). Example: `rounded-2xl` (`16px`) with `p-3` (`12px`) pairs naturally with `rounded-lg` (`8px`) inner chips/buttons; `rounded-3xl` (`24px`) with `p-4` (`16px`) pairs with `rounded-xl` (`12px`).
- **Grid & Alignment Discipline**:
  - Use CSS Grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) for equal-height card collections; keep card footer CTA rows bottom-aligned (`flex flex-col justify-between`).
  - Keep inner section gaps smaller than inter-section margins (`gap-3` inside cards vs `gap-6`/`space-y-8` between sections).
  - Never allow multi-column sidebars or tables to compress below legible width (`min-w-0` on grid/flex items, responsive stack `< lg:` when needed).

## 2. Vietnamese Typography, Labels & Worst-Case Data (`break-ui`)
- **Vietnamese Diacritic Clarity**: Always use `Be Vietnam Pro` for body/controls, `Plus Jakarta Sans` for headings, and `JetBrains Mono` for code, student codes (`HS-001`), scores, and timers. Never substitute condensed fonts that clip Vietnamese stacked tone marks (`ệ`, `ẩ`, `ữ`).
- **Number Alignment**: Put `tabular-nums` on every countdown clock, live contest score, rank index, question progress (`3 / 20`), accuracy percentage (`85%`), and Xu balance so updating digits never shift neighboring labels.
- **Zero Accidental Ellipsis (`...`)**:
  - Do NOT put `truncate` on course track titles, grade bands (`Lớp 1–4`, `Lớp 5–7`, `Lớp 8–12`), chapter names, exam titles, or primary action buttons. Allow clean 2-line wrap (`leading-snug`) with balanced line height instead.
  - Reserve `truncate` (`min-w-0 truncate`) strictly for secondary identifiers like raw email addresses or long uploaded filenames, accompanied by a `title` attribute.
- **Stress Cases to Test Before Shipping**:
  - Very long student name (`Nguyễn Trần Bảo Ngọc Minh Anh · Lớp 7A2`), single-character short name (`An`), zero completed exams (`0` empty state), `100+` exam history rows, long question option text alongside SVG block images, and small `375px` mobile viewports.

## 3. Component Craft Checklists
### 3.1 Navigation & Tabs (`TopNav`, Sub-navigation)
- Keep top bar concise: brand mark + 4–5 primary destinations + active user chip + sign-out/action button. Wrap gracefully or switch to clean compact pill bar on `< 640px`.
- Mark active navigation item unambiguously with `aria-current="page"` and strong fill/text contrast (`bg-blue-600 text-white` or `bg-[#0B2242] text-white`).
- Route switching must update `window.location.pathname` (`appRoutes.ts`) cleanly and never drop unsaved exam session state without confirmation.

### 3.2 Forms, Auth & Admin Editors
- Pair every `<input>`, `<select>`, and `<textarea>` with a visible `<label htmlFor="...">`. Place helper/error messages directly beneath the field using `aria-describedby` and crisp `rose-700` text + alert icon.
- Normalize account codes (`toUpperCase().trim()`) transparently while preserving cursor UX where appropriate; provide show/hide password toggle with dynamic `aria-label` (`Hiện mật khẩu` / `Ẩn mật khẩu`).
- Disable submit buttons while async mutations run (`disabled={busy}`) and swap label text (`Đang lưu...`, `Đang nộp bài...`) without changing button height (`whitespace-nowrap`).
- Show non-blocking inline validation immediately on invalid CSV/Excel rows, empty titles, or malformed dates before touching Firestore/Workers.

### 3.3 Exam Workspace & Question Presentation
- Keep question prompt legible (`text-base sm:text-[17.5px] leading-[1.65] font-semibold text-slate-900`) and cap horizontal text width for comfortable eye scanning.
- Answer options (`A`–`E`): tactile full-row cards (`min-h-[52px]`, keyboard shortcuts `A–E` and `←/→`), explicit `role="radiogroup"` / `aria-checked`, strong selected border + soft tinted background, distinct check/cross badges during review mode.
- Figure gallery (`QuestionFigureGallery.tsx`): click-to-zoom lightbox with `Escape` key + close button (`aria-label`), crisp `object-contain`, zero blur, and automatic fallback to `QuestionVisualRenderer` if static asset fails.
- Question Navigator grid: clear legend (`Đã chọn`, `Đánh dấu xem lại`, `Chưa làm`, `Đang xem`), minimum `40×40px` cells with `tabular-nums`, keyboard reachable.

### 3.4 Data Visualizations & Dashboards (`recharts`, Matrices, Leaderboards)
- Every chart must have clear Vietnamese axis labels, custom crisp tooltip card (`bg-white border border-slate-200 rounded-xl shadow-md`), readable contrast colors (`#0B2242`, `#0284C7`, `#10B981`, `#F59E0B`, `#EF4444`), and explicit container height (`h-[240px] w-full`) to prevent zero-height or CLS collapse.
- Pair empty charts/tables with helpful domain empty states (*"Chưa có dữ liệu bài thi tuần này — bắt đầu với Đề số 1 để mở khóa biểu đồ tiến độ"* + direct CTA button) instead of blank gray rectangles.
- Status badges in tables (Live / Upcoming / Ended / At-Risk / Passed): max 1–2 short words per badge, `whitespace-nowrap`, soft tinted background + high-contrast text (`700` weight shade) + dot or icon.

### 3.5 Modals, Lightboxes & Drawers
- Trap or manage keyboard focus cleanly on open; close on `Escape` and explicit backdrop click when non-destructive (never close an active unsaved editor accidentally on stray backdrop clicks without guard).
- Lock background scroll cleanly when full-screen study doc viewer or zoom lightbox is open, and restore on unmount.
- Keep modal headers sticky when body content scrolls (`max-h-[85vh] flex flex-col`, scrollable inner `flex-1 overflow-y-auto`), keeping primary Save/Close actions visible at footer.

## 4. Micro-Interactions, Motion & Layout Stability (`CLS = 0`)
- **What Should Move**: Tab indicators, card hover elevation/border highlight, accordion expand/collapse, modal enter/exit, button press tactile feedback, toast entry.
- **What Should NEVER Move**: Unrelated siblings shifting when badges appear, digits jumping in countdown timers (`tabular-nums`), layout height snapping when images/SVGs finish decoding, or continuous distracting bounce/pulse animations on static educational content.
- **Physics & Curves**:
  - Standard UI transition: `transition-colors duration-150 ease-out` or `transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`.
  - Tactile button press: `active:scale-[0.98]` (only on clickable buttons, never on static cards).
  - Never use `transition-all` when only `colors` or `transform` + `opacity` change (avoids accidental layout reflow transitions and bloated paint work).
- **Zero-CLS Rules**:
  - Give `<img />` explicit dimensions or constrained aspect containers (`aspect-[...]` / `h-10 w-auto` / `max-h-[420px]`) and reserve vertical space for async session banners/toasts or overlay them cleanly.
  - Pre-load critical brand header logo (`loading="eager"`). Use `loading="lazy"` on long off-screen result galleries.

## 5. UX Copywriting & Trust Signals (Vietnamese)
- **Clear & Actionable Vietnamese**: Write natural educational Vietnamese tailored to students, teachers, and parents. Avoid literal English machine-translations (`"Submit"` -> `"Nộp bài"`, `"Dashboard"` -> `"Kho đề"`, `"Streak"` -> `"Chuỗi ngày học"`).
- **Constructive Error Copy**: Every error message states (1) what happened and (2) exact next step (*"Không thể đồng bộ kết quả lúc này — bài làm đã được lưu an toàn trên máy và sẽ tự gửi lại khi có mạng."*).
- **Public Trust & Compliance**: Public landing (`AuthGateView.tsx` & `index.html`) always keeps SteamLab TL branding, track summaries, direct contact email (`nluan5517@gmail.com`), and working links to `/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, and `/dieu-khoan-su-dung`.
