# Bản nháp gắn thẻ Mạng lưới Kiến thức (692 câu HKICO)

> **Trạng thái:** `draft_pending_review` — **CHƯA ghi đè vào dữ liệu đề thi chính (`src/data/*Exams*.ts`)**.

## Thống kê bản nháp vừa sinh
- Tổng đề: **38** đề · Tổng câu hỏi: **742** câu
- Số kỹ năng (`skills`): **33** kỹ năng (phủ **33/33** kỹ năng trong ngân hàng đề)
- Số cạnh liên kết (`skill_edges`): **49** cạnh (`prerequisite`, `reinforces`, `extends`, `sibling`)
- Phân bố nhóm HKICO 2026:
  - Nhóm A (Lớp 2–4, Scratch): **240** câu
  - Nhóm B (Lớp 5–7, Blockly): **326** câu
  - Nhóm C (Lớp 8–12, Python): **176** câu
- Phân bố độ khó (1–5):
  - Mức 1: **309** · Mức 2: **102** · Mức 3: **180** · Mức 4: **124** · Mức 5: **27**
- Mức độ tin cậy tự động:
  - `high`: **599** · `medium`: **76** · `review` (ưu tiên kiểm tra trước): **67**

## Cách chủ dự án duyệt bản nháp
1. Mở [question_skill_tags_draft.csv](./question_skill_tags_draft.csv) bằng Excel / Google Sheets (hoặc xem [question_skill_tags_draft.json](./question_skill_tags_draft.json)).
2. Lọc cột `confidence = review` trước để kiểm tra và chỉnh lại `skillIds` hoặc `difficulty_1_5` nếu cần.
3. Đánh dấu `approved = TRUE` cho các câu đã duyệt.
4. Sau khi chủ dự án xác nhận duyệt bản nháp, bước hợp nhất dữ liệu chính thức sẽ đọc từ file đã duyệt (không tự ý ghi đè trước khi có xác nhận).

## Sinh lại bản nháp
```bash
npm run draft:skills
```
