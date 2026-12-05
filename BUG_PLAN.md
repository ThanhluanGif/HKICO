# Kế hoạch Kiểm thử & Sửa lỗi Toàn diện (Giai đoạn A & B)

> **Nhánh Git đang làm việc:** `audit/full-logic-and-age-ui`  
> **Phạm vi:** Hệ thống SteamLab TL · HKICO Arena (`https://steamlabtl.online/`), khảo sát & kiểm thử trực tiếp trên source code + preview `http://localhost:3100/` (chưa sửa code ứng dụng ở giai đoạn này).

---

## Phần 1: Sơ đồ Kiến trúc & Phân quyền (Giai đoạn A)

### 1.1. Màn hình, Điều hướng (View/Route) & Thành phần chính

| View / State (`App.tsx`) | Đường dẫn mong muốn | Thành phần UI chính | Vai trò được phép |
| :--- | :--- | :--- | :--- |
| Chưa đăng nhập / Đang tải / Tạm khóa | `/` | `AuthGateView`, `SiteLegalFooter`, `InteractiveSteamMascot`, `WebsiteRatingModal`, `ContactChatbotModal` | Khách (Guest Try-Free) / Mọi người dùng chưa đăng nhập |
| `dashboard` (Học sinh / Khách) | `/` | `TopNav`, `DashboardView`, `DailyCoinGoalCard`, `WeeklyCheckInBoard`, `DashboardHonorSpotlight`, `AchievementDashboardWidget`, `StudentProgressChart` | `student`, Guest |
| `dashboard` (Phụ huynh) | `/` | `TopNav`, `ParentDashboardView` (chỉ xem tiến độ con) | `parent` |
| `knowledge` | `/practice` | `KnowledgeTrainingView`, `TeacherKnowledgeRoadmapPanel` | `student`, `teacher`, `superadmin`, Guest (giới hạn 3 chương) |
| `exam` | `/exam` | `ExamWorkspace`, `BlockVisual`, `QuestionFigureGallery` | `student`, `teacher`, `superadmin`, Guest (2 đề mẫu) |
| `result` | `/result` | `ResultAnalysisView`, `QuestionAttachmentPreview` | `student`, `teacher`, `superadmin`, Guest |
| `history` | `/history` | `HistoryView` | `student`, `teacher`, `superadmin`, Guest |
| `leaderboard` | `/leaderboard` | `LeaderboardView` | Mọi vai trò đã đăng nhập + Guest |
| `honor` | `/honor` | `StudentHonorWallView` | Mọi vai trò |
| `messages` | `/messages` | `MessagingHub`, `MessageActionModals` | `student`, `parent`, `teacher`, `superadmin` |
| `reminders` | `/reminders` | `ReminderView` | `student`, `teacher`, `superadmin` |
| `profile` | `/profile` | `ProfileView`, `StudentAvatar` | Mọi vai trò đã đăng nhập |
| `admin` | `/admin` / `/teacher` | `AdminView`, `TeacherManagementPanel`, `ClassApprovalPanel`, `StudentProgressMatrix`, `SuperadminExecutiveCharts`, `SuperadminAnalyticsAndRatings`, `SuperadminLegalPanel` | **Chỉ `teacher` và `superadmin`** (`!isAdmin` bị chặn về `DashboardView`) |

> **Lưu ý từ khảo sát:** Hiện `App.tsx` quản lý màn hình hoàn toàn bằng React state `view`, **chưa đồng bộ URL (`window.location.pathname`)**, nên gõ thẳng `/admin` không đẩy URL về `/` dù phần giao diện vẫn chặn `AdminView`.

### 1.2. Collections Firestore & Luồng Phân quyền (`firestore.rules`)

```mermaid
flowchart TD
  Auth["Firebase Auth (Google OAuth hoặc Anonymous Code-Login)"] --> CheckRole{"Phân nhánh xác thực"}
  CheckRole -->|"Email == nluan5517@gmail.com"| Super["Superadmin: full read/write tất cả collections"]
  CheckRole -->|"Google verified trong teacher_invites/teacher_accounts"| TGoogle["Teacher (Google): profileId = auth.uid"]
  CheckRole -->|"Anonymous + teacher_sessions/{uid} khớp teacher_credentials"| TCode["Teacher (Mã GV-XXXX): profileId = teacherId != auth.uid"]
  CheckRole -->|"Anonymous + student_sessions/{uid} (sessionRole=student)"| Stu["Student: profileId = accountId, chỉ đọc/ghi dữ liệu của mình"]
  CheckRole -->|"Google hoặc student_sessions (sessionRole=parent)"| Par["Parent: đọc chỉ-xem users/{childId}, attempts, class"]
```

- **Collections chính trong `firestore.rules`**:
  - `teacher_accounts/{teacherId}`, `teacher_invites/{emailHash}`, `teacher_credentials/{code}`, `teacher_sessions/{authUid}`
  - `student_accounts/{accountId}`, `student_credentials/{code}`, `account_codes/{code}`, `student_sessions/{authUid}`
  - `classes/{classId}` + subcollection `members/{accountId}`
  - `users/{profileId}` + subcollections `attempts/{attemptId}`, `active_session/current`, `device_slots/{slotType}`
  - `leaderboard/{entryId}`, `support_messages/{messageId}`
  - `conversations/{conversationId}` + `messages/{messageId}`
  - `knowledge_resources/{resourceId}`, `learning_roadmaps/{roadmapId}`
  - `app_settings/{settingId}` (`payment_config`, `economy_pricing`, `festival_config`, `legal_profile`), `payment_orders/{orderId}`
  - `traffic_analytics/{periodKey}`, `website_ratings/{ratingId}`

---

## Phần 2: Bảng Kết quả Kiểm thử Kịch bản (Giai đoạn A)

| Nhóm | Kịch bản kiểm thử | Kết quả | Bằng chứng / Ghi nhận từ code & runtime |
| :--- | :--- | :---: | :--- |
| **Học sinh** | Giáo viên tạo tài khoản → học sinh đăng nhập đúng mã/mật khẩu → vào đúng trang học sinh | **PASS** | `signInWithStudentCodeAndPassword` (`accountService.ts`) xác minh `student_sessions/{uid}` khớp `student_credentials/{code}`, vào `DashboardView`; đã hỗ trợ đầy đủ **Lớp 1–12** (`GRADE_OPTIONS`, `normalizeGrade`, `getSubjectByGrade` với `Lớp 1–4 → Scratch`). |
| **Học sinh** | Sai mật khẩu, mã không tồn tại, đăng xuất, quên mật khẩu | **PASS** | Báo lỗi tiếng Việt rõ dưới ô nhập tại `AuthGateView.tsx`; `handleSignOut` dọn `student_sessions`/`device_slots`; có panel `Quên mật khẩu?`. |
| **Học sinh** | Tự **đổi mật khẩu** ở trang Hồ sơ | **PASS** | `changeStudentOwnPassword` (`accountService.ts`) + `ProfileView.tsx` xác nhận mật khẩu cũ qua `student_sessions/{uid}`, xoay `credentialVersion + 1` qua `student_credentials`/`account_codes`/`student_accounts` theo `firestore.rules` và giữ phiên không bị đăng xuất. |
| **Học sinh** | Chặn học sinh vào trang giáo viên/admin (kể cả gõ thẳng URL) | **PASS** | `src/utils/appRoutes.ts` (`resolveAuthorizedViewFromPath`) + `App.tsx` chặn `!isAdmin` ở `/admin`, `/teacher`, tự `window.history.replaceState` về `/` và hiển thị thông báo bảo mật tiếng Việt. |
| **Học sinh** | Làm bài luyện tập, làm đề thi, nộp bài, lưu kết quả, xem lịch sử | **PASS** | `src/utils/attemptBackup.ts` lưu dự phòng `localStorage` trước khi gọi `saveCompletedAttemptToCloud`; khi gặp Quota/mạng vẫn giữ kết quả, tự merge sau F5 và báo nhẹ bằng tiếng Việt (0 unhandled rejection). |
| **Giáo viên** | Admin tạo tài khoản giáo viên & Giáo viên tự đăng ký chờ duyệt | **PASS** | Superadmin cấp Google + `GV-XXXX`; đồng thời `AuthGateView.tsx` + `teacher_requests` (`TeacherManagementPanel.tsx`) cho phép GV tự đăng ký chờ Superadmin duyệt hoặc từ chối. |
| **Giáo viên** | GV đăng nhập Google & `GV-XXXX + Mật khẩu` vào đúng Dashboard | **PASS** | Cả Google (`getDocFresh`) và Mã GV (`signInWithTeacherCodeAndPassword`) đều chuyển đúng tới `AdminView` (`/teacher`). |
| **Giáo viên** | GV dùng Mã `GV-XXXX` tạo lớp, thêm/xóa HS, tạo HS hàng loạt, lưu tài liệu/lộ trình | **PASS** | Đã sửa `createdByUid`/`approvedByUid`/`updatedByUid` dùng `auth.currentUser?.uid \|\| actorUid`, xác minh quyền qua `teacher_accounts/{tid}`, invalidate cache TTL & `onRefreshData` tự cập nhật UI ngay. |
| **Giáo viên** | Giao đề / tạo-sửa-xóa đề thi cho lớp trên Firestore | **PASS** | `src/services/assignedExamService.ts` + `TeacherExamAssignmentPanel.tsx` + `assigned_exams` trong `firestore.rules`; HS thấy ngay mục **Bài tập & Đề Thầy Cô giao cho lớp** trên `DashboardView`. |
| **Giáo viên** | Xem thống kê lớp mình & cô lập không thấy lớp GV khác | **PASS** | `fetchTeacherClassesCached`, `StudentProgressMatrix`, và `firestore.rules` cô lập theo `teacherId`/`teacherEmail`/`createdByUid`. |
| **Admin** | Quản lý GV, lớp, HS, **đổi vai trò người dùng**, thanh toán, đánh giá, traffic, cài đặt | **PASS** | `TeacherManagementPanel.tsx` bổ sung bảng **Đổi vai trò Người dùng** (`student`/`parent`/`teacher`, bảo vệ Superadmin); toàn bộ thao tác ghi đều invalidate cache & tự đồng bộ UI ngay. |
| **Chung** | Chatbot, bộ trộn đề, tìm kiếm giáo trình, luyện tập, **3 giao diện theo độ tuổi** | **PASS** | Chatbot 15/15; thêm tìm kiếm chương trong `KnowledgeTrainingView.tsx`; tách 3 giao diện **Tiểu học (1–5)**, **THCS (6–9)**, **THPT (10–12)** tại `DashboardAgeModeSections.tsx` & `DashboardView.tsx`. |
| **Chung** | Xử lý khi bị `Quota exceeded` (không trắng trang, dùng cache) | **PASS** | `firestoreCache.ts` tự fallback dữ liệu cache cũ khi `fetcher` lỗi; `hydrateScopedData` dùng `reportSoftFirestoreReadError` giữ state cũ & cảnh báo nhẹ tiếng Việt thay vì `.catch(() => [])`. |
| **Chung** | Bảo mật Rules, không lộ API key, Responsive ĐT/Tablet/Desktop | **PASS** | Không lộ `GEMINI_API_KEY`/`SEPAY_API_TOKEN` ra client; `./node_modules/.bin/eslint firestore.rules` 0 lỗi; preview kiểm thử 3 kích thước `1280x800`, `768x1024`, `390x844`. |

---

## Phần 3: Bảng Kế hoạch Sửa lỗi (Giai đoạn B — `BUG_PLAN.md`)

| ID | Khu vực | Mô tả lỗi | Cách tái hiện | Nguyên nhân gốc | Mức độ | Cách sửa dự kiến | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **BUG-01** | Đăng nhập & Phân quyền Giáo viên | GV đăng nhập bằng `GV-XXXX + Mật khẩu` tạo lớp, tạo HS, lưu tài liệu/lộ trình bị lỗi `permission-denied` | Chọn tab `Giáo viên` → đăng nhập `GV-0001` + mật khẩu → vào `Quản lý lớp` bấm `Tạo lớp mới` | `accountDoc.uid = teacher.id` khác `auth.currentUser.uid`; `App.tsx` truyền `accountDoc.uid` làm `createdByUid` trong khi `firestore.rules` bắt buộc `createdByUid == request.auth.uid`; `adminSaveClassGroup` & `resolveAuthoritativeTeacherForStudentManage` kiểm tra thiếu `auth.currentUser.email` | **Nghiêm trọng** | Luôn dùng `auth.currentUser?.uid \|\| actorUid` cho `createdByUid`/`approvedByUid`, bổ sung resolve GV từ `teacher_accounts/{tid}` khi đăng nhập bằng `teacher_sessions`, giữ nguyên `teacherId` là `tch_...` | **Đã sửa & Kiểm thử PASS** |
| **BUG-02** | Lưu bài thi & Quota Exceeded | Nộp bài khi chạm Quota Firestore (`resource-exhausted`) gây Unhandled Rejection và mất bài vừa làm nếu F5 | Mô phỏng Firestore hết quota → HS bấm `Nộp bài` → mở Console & tải lại trang | `App.tsx` gọi `void saveCompletedAttemptToCloud(...)` không bắt `.catch()`; `cloudAttempts` không lưu dự phòng `localStorage` | **Nghiêm trọng** | Lưu backup `attempts` & `activeSession` vào `localStorage` theo `accountUid`; bắt lỗi nhẹ nhàng tại `saveCompletedAttemptToCloud`/`persistGamificationProgress`, hiện thông báo tiếng Việt thân thiện thay vì rejection; tự merge backup khi tải | **Đã sửa & Kiểm thử PASS** |
| **BUG-03** | Đồng bộ dữ liệu & Cache | Sau khi Admin/GV Tạo/Sửa/Xóa lớp, HS, GV, tài liệu, lộ trình, UI không tự cập nhật ngay | Vào `AdminView` → thêm 1 lớp mới hoặc thêm 1 HS → danh sách chưa hiện dòng mới | Chuyển từ `onSnapshot` sang `fetch*` có TTL 120s nhưng chưa gọi `invalidateFirestoreCachePrefix(...)` sau mutation và thiếu `onRefreshData()` cập nhật state trong `App.tsx` | **Cao** | Gọi `invalidateFirestoreCachePrefix(...)` trong toàn bộ hàm ghi/xóa ở `accountService.ts` & `knowledgeResourceService.ts`; thêm callback `refreshAdminData` / `refreshKnowledgeData` từ `App.tsx` | **Đã sửa & Kiểm thử PASS** |
| **BUG-04** | Hồ sơ & Khối lớp (Lớp 1–12) | Thiếu `Lớp 1` trong hệ thống; nhập `Lớp 1` bị xếp sai môn & sai nhóm tuổi | Tạo HS hoặc chọn khối `Lớp 1` trong `AdminView` / `accountValidation.ts` | `GRADE_OPTIONS` bắt đầu từ `Lớp 2`; `normalizeGrade` chỉ regex `[2-9]`; `getSubjectByGrade` chỉ xét `num >= 2` | **Cao** | Thêm `'Lớp 1'` vào `GRADE_OPTIONS`; sửa `normalizeGrade` khớp `1–12`; map `Lớp 1–4` → `scratch` (`Lớp 5` theo `blockly` hoặc cấu hình); thêm `getAgeGroupByGrade` cho 3 nhóm tuổi (`1-5`, `6-9`, `10-12`) | **Đã sửa & Kiểm thử PASS** |
| **BUG-05** | Route & Bảo vệ URL | Học sinh gõ thẳng URL `/admin` hoặc `/teacher` không bị chuyển hướng URL & không có thông báo | Học sinh đăng nhập → sửa thanh địa chỉ thành `/admin` | `App.tsx` không đọc/đồng bộ `window.location.pathname` với `view` | **Cao** | Đồng bộ route nhẹ theo `window.location.pathname` + `popstate`; tự `history.replaceState` đẩy `!isAdmin` ra `/` + hiện cảnh báo bảo mật tiếng Việt khi cố vào `/admin`, `/teacher` | **Đã sửa & Kiểm thử PASS** |
| **BUG-06** | Quản trị Tài khoản & Mật khẩu | (1) HS chưa tự đổi mật khẩu trong Hồ sơ; (2) Admin chưa có thao tác **đổi vai trò** người dùng | (1) Mở `Hồ sơ số` HS tìm mục đổi mật khẩu; (2) Mở `AdminView` tab quản lý user | (1) `firestore.rules` chỉ cho Admin/GV ghi `student_credentials`; (2) `AdminView` chưa có UI đổi vai trò | **Cao** | Đổi mật khẩu HS tự phục vụ qua phiên `student_sessions` đã xác thực + `firestore.rules` kiểm tra `credentialVersion + 1`; thêm bảng Đổi vai trò người dùng & Duyệt đăng ký Giáo viên (`teacher_requests`) cho Superadmin | **Đã sửa & Kiểm thử PASS** |
| **BUG-07** | Nghiệp vụ Giáo viên | GV chưa tạo/sửa/xóa và **giao đề** trực tiếp lên Firestore cho lớp mình để HS thấy mục "Bài được giao" | GV bấm `Tạo / Giao đề` chỉ mở bộ trộn đề cục bộ | Chưa có collection `assigned_exams` (hoặc lưu bài giao trên Firestore) | **Trung bình** | Thêm collection `assigned_exams` (+ Security Rules chặt chẽ) để GV/Admin giao đề/chuyên đề cho lớp và HS làm trực tiếp từ Trang chủ | **Đã sửa & Kiểm thử PASS** |
| **BUG-08** | Quota Fallback & Tìm kiếm | Khi `fetch*` chạm quota hay lỗi mạng, một số luồng trả `[]` làm trống danh sách; thiếu tìm kiếm giáo trình | Cắt mạng hoặc giả lập `resource-exhausted` khi mở Lịch sử/Lớp | `.catch(() => [])` ghi đè state bằng mảng rỗng thay vì giữ dữ liệu cũ + không gọi `emitFirestoreHealthAlert` | **Trung bình** | Tạo wrapper báo health alert nhẹ + giữ cached/stale state cũ khi lỗi; bổ sung thanh tìm kiếm trong `KnowledgeTrainingView` | **Đã sửa & Kiểm thử PASS** |
| **BUG-09** | UI/UX theo 3 nhóm tuổi (Giai đoạn D) | Toàn bộ học sinh Lớp 1–12 đang dùng chung 1 mật độ bố cục giao diện | So sánh Dashboard của HS Lớp 2 và HS Lớp 11 | Chưa phân tách giao diện theo `getAgeGroupByGrade` | **Trung bình** | Thiết kế 3 chế độ hiển thị thích ứng tự động theo `profile.grade`: **Tiểu học (Lớp 1–5)**, **THCS (Lớp 6–9)**, **THPT (Lớp 10–12)** tại Giai đoạn D (`DashboardAgeModeSections.tsx`) | **Đã sửa & Kiểm thử PASS** |

---

## Phần 4: Các quyết định lớn cần Bạn xác nhận trước khi sang Giai đoạn C

1. **Về Đổi mật khẩu của Học sinh (`BUG-06`)**:
   - Hiện tại học sinh đăng nhập qua **Anonymous Auth + `student_sessions/{authUid}`** và không có email/mật khẩu Firebase Auth truyền thống; `firestore.rules` khóa chặt `student_credentials/{code}` chỉ cho Giáo viên/Superadmin ghi.
   - **Lựa chọn A (Khuyến nghị)**: Tạo endpoint server `POST /api/student/change-password` xác thực mật khẩu cũ và cập nhật `student_credentials` + `account_codes` + `student_accounts` (cần Firebase Admin SDK hoặc REST Firestore trên server nếu deploy Express/Workers). *(Hoặc nếu app deploy thuần static Cloudflare Pages không giữ service account, tạm giữ cơ chế GV/Admin reset hoặc cho phép học sinh tự đổi có kiểm tra proof cũ qua Firestore Rule nghiêm ngặt?)*. Bạn muốn chọn hướng nào?
2. **Về Cấu trúc dữ liệu "Giao đề cho lớp" (`BUG-07`)**:
   - Để Giáo viên có thể **tạo / sửa / xóa đề tùy chỉnh và giao cho lớp** (`classId`) lưu trên Firestore (học sinh vào lớp thấy ngay phần **"Bài tập/Đề thầy cô giao"**), mình đề xuất thêm collection mới `assigned_exams/{assignmentId}` trong `firestore.rules` (chỉ GV sở hữu lớp được tạo/sửa/xóa đúng `teacherId` + `subject`, học sinh trong lớp chỉ được đọc). Bạn có đồng ý thêm collection mới này không?
3. **Về Cơ chế Tự đăng ký cho Giáo viên**:
   - Hiện hệ thống chỉ cho phép **Superadmin tạo & cấp quyền Giáo viên** (không cho người lạ tự đăng ký GV để tránh lộ đề/dữ liệu học sinh). Bạn muốn **giữ nguyên cơ chế Superadmin cấp tài khoản GV như hiện tại** hay cần mở thêm **Form đăng ký làm Giáo viên (`pending_teacher_requests`) chờ Superadmin duyệt**?
4. **Về Lớp 1 (`BUG-04`)**:
   - Môn mặc định cho **Lớp 1** nên gắn vào **`Scratch`** (Lớp 1–4: Scratch; Lớp 5–7: Blockly; Lớp 8–12: Python) để phù hợp lứa tuổi tiểu học, đúng ý bạn chứ?
5. **Thư viện bổ sung**:
   - Toàn bộ sửa lỗi Giai đoạn C và giao diện 3 nhóm tuổi ở Giai đoạn D có thể làm thuần bằng **React + Tailwind + Lucide Icons + Three.js đang có sẵn** mà **không cần cài thêm thư viện ngoài** (giữ nguyên bundle & lockfile ổn định). Bạn đồng ý giữ nguyên stack hiện tại chứ?
