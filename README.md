# SteamLab TL · HKICO Arena

Nền tảng ôn luyện và đấu trường thi thử Olympic Tin học Quốc tế **HKICO** dành cho học sinh Lớp 1–12 (**Scratch**, **Blockly**, **Python**), triển khai thực tế tại **https://steamlabtl.online/**.

## 1. Kiến trúc Backend Chính thức
- **Production Edge Backend:** Cloudflare Worker (`worker/index.ts` + `wrangler.jsonc`) xử lý các endpoint `/api/*` (tài khoản, đổi mật khẩu qua Service Account, Gemini AI tutor, Cloudflare CDN cho `dist/`).
- **Local Dev Server:** `server.ts` (Express) chỉ phục vụ chạy thử nội bộ trên máy cá nhân (`npm run dev`). Mọi logic/route production phải được duy trì trên `worker/index.ts`.

## 2. Lệnh Kiểm tra & Build
```bash
npm run check       # Chạy đầy đủ: tsc + unit test + eslint firestore.rules + vite build
npm run lint        # Kiểm tra TypeScript (tsc --noEmit)
npm test            # Chạy toàn bộ unit test (src/utils/*.test.ts)
npm run lint:rules  # Kiểm tra bảo mật Firestore Rules
npm run build       # Build production vào dist/
```

## 3. Biến môi trường & Bảo mật
- Tuyệt đối không dùng mật khẩu admin mặc định trên môi trường thật; cấu hình `ADMIN_DEFAULT_PASSWORD` và đổi mật khẩu tài khoản `ADMIN` ngay sau khi khởi tạo.
- Các secret nhạy cảm (`FIREBASE_SERVICE_ACCOUNT_JSON`, `GEMINI_API_KEY`) lưu bằng Cloudflare Worker Secrets (`npx wrangler secret put ...`), không commit vào repository.

## 4. 5 Luồng kiểm thử lõi trước mỗi lần phát hành
1. Học sinh đăng nhập bằng Mã tài khoản & Mật khẩu (`AuthGateView`).
2. Làm bài và nộp bài (kể cả khi mất mạng qua `examSubmissionQueue`).
3. Xem lịch sử làm bài & phân tích câu sai + AI giải thích (`HistoryView`, `ResultAnalysisView`).
4. Giáo viên mở Đấu trường / Giao đề / Cảnh báo học sinh yếu (`AdminView`, `TeacherExamAssignmentPanel`).
5. Phụ huynh xem Phiếu nhận xét tuần & tiến độ của con (`ParentDashboardView`).
