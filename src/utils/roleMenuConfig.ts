import type { UserRole } from '../types/exam';

export type AppTab =
  | 'home'
  | 'journey'
  | 'arena'
  | 'achievements'
  | 'dashboard'
  | 'knowledge'
  | 'messages'
  | 'history'
  | 'profile'
  | 'admin'
  | 'teacher_classes'
  | 'teacher_assignments'
  | 'teacher_grading'
  | 'teacher_reports'
  | 'parent_overview'
  | 'parent_results'
  | 'parent_schedule';

export interface RoleMenuEntrySpec {
  id: AppTab;
  label: string;
  hint: string;
}

export interface RoleMenuBlueprint {
  defaultTab: AppTab;
  sectionLabel: string;
  primaryItems: RoleMenuEntrySpec[];
  previewItems: RoleMenuEntrySpec[];
  useMobileBottomBar: boolean;
  mobileBottomItemIds: AppTab[];
}

export function getDefaultTabForRole(role: UserRole): AppTab {
  switch (role) {
    case 'superadmin':
      return 'admin';
    case 'teacher':
      return 'teacher_classes';
    case 'parent':
      return 'parent_overview';
    case 'student':
    default:
      return 'home';
  }
}

export function getRoleMenuBlueprint(role: UserRole): RoleMenuBlueprint {
  if (role === 'student') {
    const primaryItems: RoleMenuEntrySpec[] = [
      { id: 'home', label: 'Trang chủ', hint: 'Hôm nay học gì' },
      { id: 'journey', label: 'Hành trình', hint: 'Lộ trình theo chặng' },
      { id: 'knowledge', label: 'Ôn tập', hint: 'Bài giảng, Code & Câu sai' },
      { id: 'arena', label: 'Đấu trường', hint: 'Thi thử, Xếp hạng & Đội' },
      { id: 'achievements', label: 'Thành tích', hint: 'Huy hiệu, Xu & Lịch sử' },
      { id: 'profile', label: 'Hồ sơ', hint: 'Thông tin & Mật khẩu' },
    ];
    return {
      defaultTab: 'home',
      sectionLabel: 'Góc học tập của em',
      primaryItems,
      previewItems: [],
      useMobileBottomBar: true,
      mobileBottomItemIds: ['home', 'journey', 'knowledge', 'arena', 'achievements'],
    };
  }

  if (role === 'teacher') {
    const primaryItems: RoleMenuEntrySpec[] = [
      { id: 'teacher_classes', label: 'Lớp học', hint: 'Lớp, học sinh & tiến độ' },
      { id: 'teacher_assignments', label: 'Giao bài', hint: 'Chọn đề, đặt hạn & nộp' },
      { id: 'dashboard', label: 'Kho đề', hint: '35 đề chuẩn HKICO' },
      { id: 'teacher_grading', label: 'Chấm & Nhận xét', hint: 'Bài nộp & gửi phụ huynh' },
      { id: 'teacher_reports', label: 'Báo cáo', hint: 'Thống kê & câu nhiều sai' },
      { id: 'profile', label: 'Hồ sơ', hint: 'Thông tin & Mật khẩu' },
    ];
    return {
      defaultTab: 'teacher_classes',
      sectionLabel: 'Không gian giảng dạy',
      primaryItems,
      previewItems: [
        { id: 'knowledge', label: 'Bài giảng & Code Lab', hint: 'Xem góc học sinh & học liệu' },
      ],
      useMobileBottomBar: false,
      mobileBottomItemIds: [],
    };
  }

  if (role === 'parent') {
    const primaryItems: RoleMenuEntrySpec[] = [
      { id: 'parent_overview', label: 'Tổng quan con', hint: 'Tiến độ, chuỗi & kỹ năng' },
      { id: 'parent_results', label: 'Kết quả', hint: 'Điểm thi & so sánh' },
      { id: 'parent_schedule', label: 'Lịch & Thông báo', hint: 'Bài giao, lịch thi & nhắc học' },
      { id: 'profile', label: 'Hồ sơ', hint: 'Tài khoản & Mật khẩu' },
    ];
    return {
      defaultTab: 'parent_overview',
      sectionLabel: 'Đồng hành cùng con',
      primaryItems,
      previewItems: [],
      useMobileBottomBar: true,
      mobileBottomItemIds: ['parent_overview', 'parent_results', 'parent_schedule', 'profile'],
    };
  }

  // superadmin
  return {
    defaultTab: 'admin',
    sectionLabel: 'Quản trị hệ thống',
    primaryItems: [
      { id: 'admin', label: 'Quản trị', hint: 'Học viên, Lớp, Nội dung & Cấu hình' },
      { id: 'profile', label: 'Hồ sơ', hint: 'Thông tin & Mật khẩu' },
    ],
    previewItems: [
      { id: 'dashboard', label: 'Kho đề', hint: '35 đề chuẩn HKICO' },
      { id: 'knowledge', label: 'Ôn tập', hint: 'Bài giảng & Code Lab' },
    ],
    useMobileBottomBar: false,
    mobileBottomItemIds: [],
  };
}
