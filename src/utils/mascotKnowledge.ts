import { CourseSubject, SUBJECT_INFO, UserRole } from '../types/exam';
import { stripVietnameseDiacritics } from './chatGuardrails';
import { generateLocalTutorReply } from './localTutorEngine';

export interface MascotKnowledgeContext {
  role?: UserRole | 'guest';
  userName?: string;
  grade?: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  isSignedIn: boolean;
  mascotName: string;
  unreadSupportReplies?: number;
}

function hasAny(norm: string, patterns: string[]): boolean {
  return patterns.some((p) => norm.includes(p));
}

export function generateMascotQuickReply(
  input: string,
  context: MascotKnowledgeContext
): string {
  const raw = input.trim();
  if (!raw) {
    return `Chào bạn, mình là ${context.mascotName}! Bạn cần hỏi gì về bài học Scratch/Blockly/Python hoặc cách dùng SteamLab TL cứ nhắn nhé.`;
  }

  const norm = stripVietnameseDiacritics(raw);
  const subj = context.activeSubject ?? 'blockly';
  const subjLabel = SUBJECT_INFO[subj].label;
  const greeting = context.userName ? `Bạn ${context.userName} ơi, ` : '';

  // 1. Technical support & admin reply notification status
  if (
    hasAny(norm, [
      'ky thuat',
      'ho tro',
      'nhan admin',
      'rep',
      'phan hoi',
      'bao loi',
      'tin nhan ho tro',
    ])
  ) {
    const unreadHint =
      context.unreadSupportReplies && context.unreadSupportReplies > 0
        ? ` Hiện bạn đang có ${context.unreadSupportReplies} phản hồi mới từ Kỹ thuật/Admin chưa đọc — bấm "Gia sư AI 3D" → tab "Hỗ trợ kỹ thuật" để xem ngay (xem xong số thông báo sẽ tự tắt nhé)!`
        : ' Khi Kỹ thuật/Admin phản hồi, nút sẽ hiện thông báo số lượng chưa xem; sau khi bạn mở tab "Hỗ trợ kỹ thuật" đọc xong, nút sẽ trở lại bình thường.';
    return `${greeting}để nhắn cho Kỹ thuật hoặc Admin, bạn mở "Gia sư AI 3D" bên dưới → chọn tab "Hỗ trợ kỹ thuật" rồi gửi nội dung cần giúp nhé.${unreadHint}`;
  }

  // 2. Scoring rules (exact HKICO preliminary vs national final formula)
  if (
    hasAny(norm, [
      'tinh diem',
      'diem so',
      'thang diem',
      'cong diem',
      'tru diem',
      'bo trong',
      '+2',
      '+4',
      '-1',
    ])
  ) {
    return `${greeting}HKICO tính điểm theo đúng 2 vòng thi: (1) Vòng loại Quốc gia (Preliminary): đúng +2đ, sai -1đ, bỏ trống 0đ, cộng 16đ nền; (2) Chung kết Quốc gia (National Final): đúng +4đ, sai -1đ, bỏ trống 0đ, cộng 20đ nền (tổng tối thiểu 0đ). Nếu câu nào chưa chắc, em hãy bỏ trống hoặc cắm cờ xem lại nhé!`;
  }

  // 3. Passwords (student self-change + forgot password)
  if (hasAny(norm, ['doi mat khau', 'quen mat khau', 'mat khau', 'reset mat khau'])) {
    return `${greeting}học sinh có thể tự đổi mật khẩu ngay trong mục "Hồ sơ" (xác nhận mật khẩu hiện tại → nhập mật khẩu mới 4–64 ký tự). Nếu quên mật khẩu, bạn nhắn Giáo viên lớp hoặc mở "Gia sư AI 3D → Hỗ trợ kỹ thuật" để nhờ cấp lại nhé!`;
  }

  // 4. Parent role & child monitoring
  if (
    hasAny(norm, [
      'phu huynh',
      'theo doi con',
      'lien ket con',
      'bo me',
      'cha me',
    ])
  ) {
    return 'Phụ huynh chọn tab "Phụ huynh" ở màn hình đăng nhập, nhập Mã học sinh + mật khẩu của con (hoặc liên kết qua Google) để xem lịch sử làm bài, điểm mạnh/yếu, chuỗi học và nhận xét của con hoàn toàn chỉ-xem!';
  }

  // 5. Teacher role, classes, assigned exams & self-registration
  if (
    hasAny(norm, [
      'giao vien',
      'gv-',
      'tao lop',
      'giao de',
      'thay co giao',
      'dang ky giao vien',
      'cap tai khoan hoc sinh',
    ])
  ) {
    return `${greeting}Giáo viên đăng nhập tại tab "Giáo viên" bằng Google hoặc Mã GV (GV-XXXX) + Mật khẩu; giáo viên mới có thể bấm "Gửi đăng ký chờ Superadmin duyệt" ngay tại đó. Sau khi vào Dashboard, thầy/cô có thể tạo lớp, cấp tài khoản học sinh và vào tab "Giao đề" để giao đề chuẩn/câu hỏi chuyên đề lên lớp (học sinh thấy ngay ở Trang chủ)!`;
  }

  // 6. Login basics
  if (hasAny(norm, ['dang nhap', 'ma hoc sinh', 'te-', 'tai khoan', 'dang ky'])) {
    return 'Trên thanh đăng nhập có 3 tab: Học sinh (dùng Mã TE-XXXXXX + mật khẩu do giáo viên cấp, hoặc bấm Học thử miễn phí), Giáo viên (Google / Mã GV-XXXX / đăng ký chờ duyệt), và Phụ huynh (liên kết theo mã con).';
  }

  // 7. Age-group adaptive UI & Grade 1-12 mapping
  if (
    hasAny(norm, [
      'lop 1',
      'tieu hoc',
      'thcs',
      'thpt',
      'do tuoi',
      'giao dien',
      'khoi lop',
      'scratch',
      'blockly',
      'python',
    ]) &&
    !hasAny(norm, ['code', 'lenh', 'vong lap', 'print(', 'len(', 'list', 'def ', 'bien ', 'ham '])
  ) {
    return `${greeting}hệ thống hỗ trợ đủ Lớp 1–12 theo 3 môn: Scratch (Lớp 1–4), Blockly (Lớp 5–7) và Python (Lớp 8–12). Giao diện Trang chủ tự điều chỉnh theo khối lớp của em: Tiểu học (Lớp 1–5) gọn nhẹ tối đa 4 thẻ lớn; THCS (Lớp 6–9) có XP, mục tiêu ngày & danh sách gom nhóm; THPT (Lớp 10–12) dạng bảng phân loại Môn → Chuyên đề → Độ khó kèm sắp xếp!`;
  }

  // 8. Weekly check-in & Mascot 3D collection
  if (
    hasAny(norm, [
      'diem danh',
      '7 ngay',
      'mascot',
      'linh vat',
      'rong',
      'cu tri thuc',
      'doi mascot',
    ])
  ) {
    return `${greeting}bạn vào "Cửa hàng Xu → Nhiệm vụ & Điểm danh 7 ngày" để nhận Xu và lượt AI Pro mỗi ngày; đủ 7 ngày trong tuần sẽ mở khóa miễn phí Linh vật 3D Rồng Vàng Hoàng Kim! Bạn cũng có thể đổi giữa các Linh vật 3D đã sở hữu ngay ở hàng nút phía trên khung chat này.`;
  }

  // 9. Xu Store, SePay VietQR & Course/PDF unlocking
  if (
    hasAny(norm, [
      'nap xu',
      'vietqr',
      'sepay',
      'cua hang',
      'mua khoa',
      'mo khoa mon',
      'tai lieu pdf',
      'gia xu',
    ])
  ) {
    return `${greeting}bạn mở "Cửa hàng Xu" trên thanh điều hướng để nạp Xu tự động qua VietQR SePay 24/7, mở khóa thêm khóa học Scratch/Blockly/Python, mở vé đọc tài liệu PDF hoặc đổi Avatar & Mascot 3D.`;
  }

  // 10. Honor wall, XP, badges, streak, leaderboard
  if (
    hasAny(norm, [
      'vinh danh',
      'bang vang',
      'xep hang',
      'huy hieu',
      'streak',
      'xp',
      'cap do',
    ])
  ) {
    return `${greeting}mỗi lần hoàn thành bài luyện tập hoặc đề thi bạn đều được cộng XP tăng cấp, tích lũy chuỗi ngày (Streak) và tự động mở khóa huy hiệu. Vào mục "Thành tích & Tiến độ" trên menu để xem Bảng xếp hạng và Bảng Vàng Vinh Danh nhé!`;
  }

  // 11. Practice tools: curriculum search, exam mixer, generator
  if (
    hasAny(norm, [
      'luyen tap',
      'bo tron',
      'tron de',
      'sinh de',
      'giao trinh',
      'tim kiem',
      'bai hoc',
      'lo trinh',
    ])
  ) {
    return `${greeting}bạn vào mục "Luyện tập" trên thanh menu để: (1) Tìm kiếm & học theo các chương Giáo trình ${subjLabel} có ảnh đề thật, (2) Dùng Bộ trộn đề giữ chuẩn Dễ – Trung bình – Khó, (3) Sinh đề phản xạ theo điểm yếu, hoặc xem Lộ trình AI do thầy cô giao!`;
  }

  // 12. Website 1-5 star rating
  if (hasAny(norm, ['danh gia', '1-5 sao', 'cham sao', 'gop y'])) {
    return 'Bạn bấm nút "Đánh giá" màu vàng cam ngay cạnh mình để chấm từ 1★ đến 5★ và gửi góp ý cho Ban Quản trị SteamLab TL nhé!';
  }

  // 13. Greeting
  if (/^(xin\s*)?(chao|hello|hi|hey|alo)\b/.test(norm)) {
    return `Xin chào${context.userName ? ` ${context.userName}` : ''}! Mình là ${context.mascotName} của SteamLab TL · HKICO Arena. Bạn có thể hỏi mình về cách tính điểm HKICO, lớp học, đổi mật khẩu, bài thầy cô giao, Cửa hàng Xu hoặc giải bài ${subjLabel}!`;
  }

  // 14. Delegate coding / math / detailed platform queries to grounded Local Tutor Engine
  const tutorResult = generateLocalTutorReply({
    userMessage: raw,
    studentContext: {
      name: context.userName,
      grade: context.grade,
      activeSubject: subj,
      allowedSubjects: context.allowedSubjects,
      isAdmin: context.role === 'superadmin' || context.role === 'teacher',
      isSignedIn: context.isSignedIn,
    },
  });

  if (
    tutorResult.reply &&
    !tutorResult.reply.startsWith('Mình chưa có thông tin này')
  ) {
    return tutorResult.reply;
  }

  // 15. Honest refusal when outside platform knowledge (never fabricate or give unrelated 3D boilerplate)
  return `Mình chưa có thông tin chính xác về "${raw}" trong dữ liệu của SteamLab TL · HKICO Arena nên mình không đoán nhé! Bạn có thể hỏi về cách dùng website (tài khoản, lớp học, cách tính điểm HKICO, đổi mật khẩu, hỗ trợ kỹ thuật), kiến thức ${subjLabel}, hoặc bấm "Gia sư AI 3D" bên dưới để hỏi chi tiết hơn.`;
}
