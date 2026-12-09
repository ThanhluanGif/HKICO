# HKICO Arena · `note_pass_tracker.md` (Gate PASS/FAIL Tracker)

> Dự án: **SteamLab TL · HKICO Arena** (`https://steamlabtl.online/`)  
> Repo: `github.com/ThanhluanGif/HKICO`  
> Thể lệ áp dụng: **HKICO 2026** — Nhóm A (Lớp 2–4, Scratch), Nhóm B (Lớp 5–7, Blockly — ưu tiên giai đoạn đầu), Nhóm C (Lớp 8–12, Python). Lớp 1 nằm ngoài thể lệ 2026.

---

## 1. Nền tảng lõi đã hoàn tất trước chương trình UI v2

| Gate nền tảng | Nội dung | Trạng thái | Bằng chứng |
| :--- | :--- | :---: | :--- |
| **Gate 0–9 (Core v1)** | 35 đề / 692 câu, 4 vai trò (SuperAdmin, GV, HS, PH), Firestore Rules, Workers, 131 unit tests + 7 data tests | **NOTE PASS** | Tag `v1.0-core-stable`, commit `0a51d4f` |
| **Vimuse Audit (8/12/2026)** | 4 trang tĩnh `/gioi-thieu`, `/lien-he`, `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung` + liên kết trang chủ/chân trang + SEO/Headers/404 | **PASS** | Commit `c282c69`, live HTTP `200` trên `https://steamlabtl.online/` |

---

## 2. Chương trình Tái tạo Giao diện & Mạng lưới Kiến thức (`ui_v2`)

| GĐ / Lát | Phạm vi | Điều kiện qua cổng | Trạng thái | Ghi chú & Bằng chứng |
| :--- | :--- | :--- | :---: | :--- |
| **GĐ 0** | Đóng băng bản ổn định hiện tại | Có git tag `v-stable`, deploy lại được trong < 10 phút | **PASS** | Tag annotated `v-stable` gắn tại commit `0a51d4f` |
| **GĐ 1 · Lát 1** | Dữ liệu mạng lưới kiến thức (`skills`, `skill_edges`, `student_skill`, `review_queue`) + gắn thẻ NHÁP 692 câu + Firestore Rules | Mọi câu (692/692) có `skillIds`/`difficulty (1–5)`/`group (A/B/C)` ở file nháp (chưa ghi đè đề chính); 131 test cũ + test mới PASS; `eslint firestore.rules` 0 lỗi; chưa đụng UI | **PASS** *(Chờ duyệt bản nháp)* | `src/types/knowledgeGraph.ts`, `src/data/knowledgeGraphSeed.ts` (33 skills, 49 edges đủ 4 loại, DAG không chu trình), `src/utils/knowledgeGraph.ts`, `scripts/generate-question-skill-drafts.ts`, `data-drafts/question_skill_tags_draft.{json,csv}`, `firestore.rules` (+203 dòng), `npm test` **138/138 PASS**, `src/data/*.test.ts` **7/7 PASS**, `eslint firestore.rules` **0 lỗi**, `vite build` **PASS** |
| **GĐ 2 · Lát 2** | Design system 3 theme (A/B/C + C-compact) + `/v2/styleguide` + đồng bộ toàn bộ giao diện Trang chủ, Đăng nhập/Đăng ký và 4 vai trò sau đăng nhập | 1 bộ token & component dùng chung cho 3 theme; `/v2/styleguide` hiển thị đủ A/B/C; tích hợp `SkillMapPanel` cho Học sinh & Phụ huynh; giữ nguyên toàn bộ test cũ PASS | **PASS** | `src/utils/hkicoTheme.ts`, `src/components/V2StyleguideView.tsx`, `src/components/SkillMapPanel.tsx`, `TopNav.tsx`, `DashboardView.tsx`, `ParentDashboardView.tsx`, `AdminView.tsx`, `KnowledgeTrainingView.tsx`, `HistoryView.tsx`, `ProfileView.tsx`, `ExamWorkspace.tsx`, `ResultAnalysisView.tsx`, `AuthGateView.tsx` |
| **GĐ 3 · Lát 3** | Khung Học sinh dưới `ui_v2` (ưu tiên Nhóm B) + Tổng quan + Bản đồ kỹ năng | Học sinh không đọc được dữ liệu học sinh khác (test Rules) | **PENDING** | — |
| **GĐ 4 · Lát 4** | Luyện đề & Ôn tập ngắt quãng (1/3/7 ngày) gắn `student_skill` & `review_queue` | Có test thuật toán chọn câu và lịch ôn | **PENDING** | — |
| **GĐ 4 · Lát 5** | Phụ huynh: mã mời liên kết + báo cáo con không so sánh áp lực | Phụ huynh chỉ thấy con đã liên kết | **PENDING** | — |
| **GĐ 4 · Lát 6** | Giáo viên: quản lý lớp, giao bài, hạn nộp, học sinh cần hỗ trợ, kỹ năng yếu cả lớp | Giáo viên chỉ thấy lớp mình phụ trách | **PENDING** | — |
| **GĐ 4 · Lát 7** | Admin: quản lý người dùng, duyệt gắn thẻ đề, chất lượng câu hỏi, kỳ thi, audit log | Toàn quyền có audit log | **PENDING** | — |
| **GĐ 4 · Lát 8** | Thi thử HKICO 2026 theo nhóm A/B/C (chịu mất mạng, hết giờ, chống nộp đúp) | Test mất mạng / hết giờ / nộp hai lần PASS | **PENDING** | — |
| **GĐ 5 · Lát 9** | Chuẩn bị chạy thử 2 tuần với 1 lớp (bật `ui_v2` theo lớp, đo retention 7 ngày, checklist quay lui) | Không lỗi chặn, có kế hoạch quay lui | **PENDING** | — |

---

## 3. Chi tiết nghiệm thu GĐ 1 · Lát 1 (2026-12-09)

- **Schema & Seed (`src/types/knowledgeGraph.ts`, `src/data/knowledgeGraphSeed.ts`)**:
  - 9 chủ đề (`KNOWLEDGE_TOPICS`) ánh xạ 1-1 với `TopicCategory` hiện có.
  - **33 kỹ năng (`skills`)**: Nhóm A Scratch (`11`), Nhóm B Blockly (`12`), Nhóm C Python (`10`).
  - **49 cạnh (`skill_edges`)**: phủ đủ 4 loại `prerequisite` (đã kiểm chứng DAG không chu trình), `reinforces`, `extends`, `sibling`.
- **Gắn thẻ NHÁP 692 câu (`data-drafts/question_skill_tags_draft.{json,csv}`)**:
  - Tổng: **35 đề / 692 câu** (`A = 240`, `B = 276`, `C = 176`).
  - Độ khó (1–5): Mức 1 (`309`), Mức 2 (`102`), Mức 3 (`152`), Mức 4 (`110`), Mức 5 (`19`).
  - Tin cậy tự động: `high = 561`, `medium = 70`, `review = 61` (cần chủ dự án ưu tiên rà soát).
  - Phủ **33/33** kỹ năng; toàn bộ bản ghi đánh dấu `approved: false`; **0 dòng sửa** trong `src/data/*Exams*.ts`.
- **Bảo mật dữ liệu (`firestore.rules`, `firebase-blueprint.json`)**:
  - Thêm 4 collection `skills`, `skill_edges`, `student_skill`, `review_queue` với validator `hasOnly`/`hasAll`, giới hạn biên chống DoS, khóa bất biến định danh trên `update`, cô lập `studentUid == myUid()` / `isParentOf(...)` / `ownsStudent(...)` / `isSuperadmin()`.
  - `npm run lint:rules` (`eslint firestore.rules`): **0 lỗi, 0 cảnh báo**.
- **Giao diện hiện tại**: **Không sửa bất kỳ component UI nào** (`src/components/*`, `src/App.tsx` giữ nguyên 100%).

---

## 4. Rủi ro & Kế hoạch quay lui (Rollback) cho Lát 1

1. **Rủi ro đã nhận diện**:
   - ~61/692 câu ở mức tin cậy `review` do nội dung đề bài nằm chủ yếu trong hình ảnh/khối lệnh ít từ khóa text → cần chủ dự án rà nhanh trong `data-drafts/question_skill_tags_draft.csv` trước khi duyệt hợp nhất.
   - `firestore.rules` mới cần được deploy lên Firebase project (nếu môi trường hiện tại chưa đăng nhập Firebase CLI thì chạy `npx firebase-tools deploy --only firestore:rules` từ máy có quyền) trước khi Lát 3/4 ghi dữ liệu thật vào 4 collection mới.
2. **Cách quay lui (< 5 phút)**:
   - Quay về mã nguồn trước Lát 1: `git checkout v-stable` (hoặc `git revert <commit-lat-1>`).
   - Deploy lại Worker bản đóng băng: `npx wrangler deploy`.
   - Khôi phục Firestore Rules bản cũ từ `v-stable`: `git show v-stable:firestore.rules > firestore.rules && npx firebase-tools deploy --only firestore:rules`.
