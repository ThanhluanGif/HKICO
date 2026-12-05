import { getGmt7DateKey } from './monetization';

export type FestivalEventId =
  | 'default'
  | 'christmas'
  | 'tet'
  | 'valentine'
  | 'womens_day_march'
  | 'hung_kings'
  | 'reunification'
  | 'childrens_day'
  | 'national_day'
  | 'back_to_school'
  | 'mid_autumn'
  | 'womens_day_oct'
  | 'halloween'
  | 'teachers_day';

export type FestivalThemeSelection = 'auto' | FestivalEventId;

export type FestivalAnimationKind =
  | 'none'
  | 'christmas_santa_snow'
  | 'tet_blossoms_fireworks'
  | 'mid_autumn_lanterns'
  | 'flags_peace_doves'
  | 'national_flags_fireworks'
  | 'teachers_sunflowers'
  | 'childrens_balloons'
  | 'back_to_school_stars'
  | 'womens_roses'
  | 'halloween_spooky_cute'
  | 'hung_kings_lotus'
  | 'valentine_hearts';

export interface FestivalThemeDefinition {
  id: FestivalEventId;
  name: string;
  shortName: string;
  dateLabel: string;
  greetingTitle: string;
  greetingSubtitle: string;
  animationKind: FestivalAnimationKind;
  bannerGradientClass: string;
  accentHex: string;
  secondaryHex: string;
  /** 3–4 dominant holiday theme colors shown in swatches & full-site theming */
  paletteSwatches: string[];
  paletteLabel: string;
  particleSymbols: string[];
  particleColors: string[];
  topGarlandColors: string[];
}

export const FESTIVAL_THEMES: Record<FestivalEventId, FestivalThemeDefinition> = {
  default: {
    id: 'default',
    name: 'Mặc định SteamLab TL',
    shortName: 'Mặc định',
    dateLabel: 'Quanh năm',
    greetingTitle: 'Đấu trường Tin học SteamLab TL',
    greetingSubtitle: 'Giao diện tiêu chuẩn gọn nhẹ, tập trung tối đa cho ôn luyện HKICO.',
    animationKind: 'none',
    bannerGradientClass: 'from-[#0B2242] via-[#0E315C] to-[#0099D6]',
    accentHex: '#0099D6',
    secondaryHex: '#FF8800',
    paletteSwatches: ['#0B2242', '#0099D6', '#FF8800', '#F3F7FC'],
    paletteLabel: 'Xanh Navy · Cyan · Cam STEAM',
    particleSymbols: [],
    particleColors: [],
    topGarlandColors: [],
  },
  christmas: {
    id: 'christmas',
    name: 'Giáng Sinh An Lành (Noel)',
    shortName: 'Giáng Sinh',
    dateLabel: '01/12 – 26/12',
    greetingTitle: 'Giáng Sinh An Lành · Merry Christmas!',
    greetingSubtitle: 'Ông già Noel & đàn tuần lộc mang sắc Đỏ – Trắng – Nâu bánh gừng – Xanh thông cùng quà Xu HKICO!',
    animationKind: 'christmas_santa_snow',
    bannerGradientClass: 'from-[#991B1B] via-[#7C3A16] to-[#166534]',
    accentHex: '#C81E1E',
    secondaryHex: '#166534',
    paletteSwatches: ['#C81E1E', '#FFFFFF', '#7C4A22', '#166534'],
    paletteLabel: 'Đỏ Noel · Trắng tuyết · Nâu bánh gừng · Xanh thông',
    particleSymbols: ['❄', '❅', '❆', '✦'],
    particleColors: ['#FFFFFF', '#FEE2E2', '#BBF7D0', '#FEF08A'],
    topGarlandColors: ['#DC2626', '#FFFFFF', '#92400E', '#16A34A', '#FACC15'],
  },
  tet: {
    id: 'tet',
    name: 'Tết Nguyên Đán (Xuân Việt Nam)',
    shortName: 'Tết Nguyên Đán',
    dateLabel: '25 Chạp – Mùng 10 ÂL',
    greetingTitle: 'Chúc Mừng Năm Mới · An Khang Thịnh Vượng!',
    greetingSubtitle: 'Sắc Đỏ son – Vàng hoa mai – Hồng đào khoe sắc, lì xì Xu may mắn chúc bạn học giỏi rinh Huy chương Vàng!',
    animationKind: 'tet_blossoms_fireworks',
    bannerGradientClass: 'from-[#B91C1C] via-[#DC2626] to-[#D97706]',
    accentHex: '#DC2626',
    secondaryHex: '#D97706',
    paletteSwatches: ['#DC2626', '#FACC15', '#FFFBEB', '#EC4899'],
    paletteLabel: 'Đỏ lì xì · Vàng mai · Kem ấm · Hồng đào',
    particleSymbols: ['🌸', '🌼', '🧧', '✦'],
    particleColors: ['#F472B6', '#FACC15', '#FB7185', '#FDE047'],
    topGarlandColors: ['#DC2626', '#FACC15', '#EF4444', '#F59E0B', '#F472B6'],
  },
  valentine: {
    id: 'valentine',
    name: 'Lễ Tình Nhân & Yêu Thương (14/2)',
    shortName: 'Valentine 14/2',
    dateLabel: '12/02 – 15/02',
    greetingTitle: 'Ngày Yêu Thương 14/2 · Lan Tỏa Niềm Vui',
    greetingSubtitle: 'Sắc Hồng dâu – Đỏ trái tim – Nâu sô-cô-la ngọt ngào gửi lời chúc đến gia đình, thầy cô và bạn bè!',
    animationKind: 'valentine_hearts',
    bannerGradientClass: 'from-[#9F1239] via-[#DB2777] to-[#6B3A26]',
    accentHex: '#E11D48',
    secondaryHex: '#6B3A26',
    paletteSwatches: ['#E11D48', '#F472B6', '#FFF5F7', '#6B3A26'],
    paletteLabel: 'Đỏ dâu · Hồng phấn · Trắng kem · Nâu sô-cô-la',
    particleSymbols: ['♥', '♡', '✿'],
    particleColors: ['#FB7185', '#F472B6', '#FDA4AF', '#FDE68A'],
    topGarlandColors: ['#E11D48', '#F472B6', '#7C3A26', '#FBBF24'],
  },
  womens_day_march: {
    id: 'womens_day_march',
    name: 'Quốc Tế Phụ Nữ (08/3)',
    shortName: 'Quốc tế Phụ nữ 8/3',
    dateLabel: '06/03 – 09/03',
    greetingTitle: 'Chúc Mừng Ngày Quốc Tế Phụ Nữ 8/3!',
    greetingSubtitle: 'Kính chúc các Cô giáo, Mẹ và các bạn nữ sinh luôn rạng rỡ, hạnh phúc và tỏa sáng!',
    animationKind: 'womens_roses',
    bannerGradientClass: 'from-[#BE185D] via-[#E11D48] to-[#D97706]',
    accentHex: '#DB2777',
    secondaryHex: '#15803D',
    paletteSwatches: ['#DB2777', '#FBCFE8', '#FFFFFF', '#15803D'],
    paletteLabel: 'Hồng hoa tulip · Phấn hồng · Trắng · Xanh lá',
    particleSymbols: ['🌷', '🌸', '✿', '♥'],
    particleColors: ['#F472B6', '#FB7185', '#FBCFE8', '#FDE047'],
    topGarlandColors: ['#EC4899', '#F43F5E', '#F9A8D4', '#22C55E'],
  },
  hung_kings: {
    id: 'hung_kings',
    name: 'Giỗ Tổ Hùng Vương (10/3 ÂL)',
    shortName: 'Giỗ Tổ Hùng Vương',
    dateLabel: '08/3 – 11/3 ÂL',
    greetingTitle: 'Giỗ Tổ Hùng Vương 10/3 Âm Lịch · Uống Nước Nhớ Nguồn',
    greetingSubtitle: 'Sắc Nâu đồng Đông Sơn – Vàng hoàng kim – Đỏ son lễ hội — Tự hào con Lạc cháu Hồng!',
    animationKind: 'hung_kings_lotus',
    bannerGradientClass: 'from-[#78350F] via-[#991B1B] to-[#B45309]',
    accentHex: '#92400E',
    secondaryHex: '#B91C1C',
    paletteSwatches: ['#78350F', '#D97706', '#FEFCE8', '#991B1B'],
    paletteLabel: 'Nâu trống đồng · Vàng kim · Giấy dó · Đỏ son',
    particleSymbols: ['🪷', '✦', '★'],
    particleColors: ['#F59E0B', '#FDE047', '#F472B6', '#DC2626'],
    topGarlandColors: ['#991B1B', '#B45309', '#FACC15', '#78350F'],
  },
  reunification: {
    id: 'reunification',
    name: 'Giải Phóng Miền Nam & 1/5 (30/4 – 01/5)',
    shortName: '30/4 – 01/5',
    dateLabel: '28/04 – 02/05',
    greetingTitle: 'Chào Mừng 30/4 & Quốc Tế Lao Động 01/5!',
    greetingSubtitle: 'Rợp trời cờ đỏ sao vàng & cánh chim hòa bình xanh — Tiếp bước thế hệ trẻ sáng tạo tri thức số!',
    animationKind: 'flags_peace_doves',
    bannerGradientClass: 'from-[#B91C1C] via-[#DC2626] to-[#0369A1]',
    accentHex: '#DC2626',
    secondaryHex: '#0284C7',
    paletteSwatches: ['#DC2626', '#FACC15', '#FFFFFF', '#0284C7'],
    paletteLabel: 'Đỏ cờ · Vàng sao · Trắng · Xanh hòa bình',
    particleSymbols: ['★', '🕊', '✦'],
    particleColors: ['#FACC15', '#EF4444', '#FFFFFF', '#38BDF8'],
    topGarlandColors: ['#DC2626', '#FACC15', '#0284C7', '#FDE047'],
  },
  childrens_day: {
    id: 'childrens_day',
    name: 'Quốc Tế Thiếu Nhi (01/6)',
    shortName: 'Thiếu nhi 1/6',
    dateLabel: '29/05 – 02/06',
    greetingTitle: 'Chúc Mừng Ngày Quốc Tế Thiếu Nhi 01/6!',
    greetingSubtitle: 'Chúc các lập trình viên nhí thật nhiều niềm vui, khỏe mạnh, sáng tạo và học thật vui!',
    animationKind: 'childrens_balloons',
    bannerGradientClass: 'from-[#0284C7] via-[#16A34A] to-[#F97316]',
    accentHex: '#0284C7',
    secondaryHex: '#F97316',
    paletteSwatches: ['#0284C7', '#F97316', '#16A34A', '#FACC15'],
    paletteLabel: 'Xanh trời · Cam vui nhộn · Xanh lá · Vàng kẹo',
    particleSymbols: ['🎈', '★', '✦', '🎉'],
    particleColors: ['#38BDF8', '#F472B6', '#FACC15', '#34D399', '#A78BFA'],
    topGarlandColors: ['#38BDF8', '#FB7185', '#FACC15', '#22C55E', '#F97316'],
  },
  national_day: {
    id: 'national_day',
    name: 'Quốc Khánh Việt Nam (02/9)',
    shortName: 'Quốc Khánh 2/9',
    dateLabel: '30/08 – 03/09',
    greetingTitle: 'Chào Mừng Quốc Khánh Nước CHXHCN Việt Nam 02/9!',
    greetingSubtitle: 'Tự hào sắc Đỏ cờ Tổ quốc – Vàng sao năm cánh — Trí tuệ trẻ Việt Nam vươn tầm Olympiad!',
    animationKind: 'national_flags_fireworks',
    bannerGradientClass: 'from-[#991B1B] via-[#DC2626] to-[#CA8A04]',
    accentHex: '#B91C1C',
    secondaryHex: '#EAB308',
    paletteSwatches: ['#B91C1C', '#FACC15', '#FFFDF5', '#78350F'],
    paletteLabel: 'Đỏ Tổ quốc · Vàng sao · Trắng ngà · Nâu lịch sử',
    particleSymbols: ['★', '✦', '★'],
    particleColors: ['#FACC15', '#FDE047', '#EF4444', '#FFFFFF'],
    topGarlandColors: ['#DC2626', '#FACC15', '#B91C1C', '#FDE047'],
  },
  back_to_school: {
    id: 'back_to_school',
    name: 'Khai Giảng Năm Học Mới (05/9)',
    shortName: 'Khai Giảng 5/9',
    dateLabel: '04/09 – 08/09',
    greetingTitle: 'Chào Mừng Ngày Toàn Dân Đưa Trẻ Đến Trường 05/9!',
    greetingSubtitle: 'Sắc Xanh học đường – Vàng trống trường – Xanh bảng lớp, khởi đầu năm học chinh phục HKICO!',
    animationKind: 'back_to_school_stars',
    bannerGradientClass: 'from-[#1E3A8A] via-[#0284C7] to-[#047857]',
    accentHex: '#1D4ED8',
    secondaryHex: '#047857',
    paletteSwatches: ['#1D4ED8', '#047857', '#F59E0B', '#F8FAFC'],
    paletteLabel: 'Xanh đồng phục · Xanh bảng · Vàng trống · Trắng',
    particleSymbols: ['★', '✎', '✦'],
    particleColors: ['#38BDF8', '#FACC15', '#34D399', '#FFFFFF'],
    topGarlandColors: ['#1D4ED8', '#F59E0B', '#059669', '#38BDF8'],
  },
  mid_autumn: {
    id: 'mid_autumn',
    name: 'Tết Trung Thu (Rằm Tháng 8 ÂL)',
    shortName: 'Trung Thu',
    dateLabel: '10/8 – 16/8 ÂL',
    greetingTitle: 'Vui Hội Trăng Rằm · Tết Trung Thu Đoàn Viên!',
    greetingSubtitle: 'Ánh trăng Vàng – Đèn ông sao Cam Đỏ – Đêm xanh huyền diệu — Phá cỗ vui vẻ & điểm danh nhận quà!',
    animationKind: 'mid_autumn_lanterns',
    bannerGradientClass: 'from-[#1E1B4B] via-[#B45309] to-[#EA580C]',
    accentHex: '#EA580C',
    secondaryHex: '#312E81',
    paletteSwatches: ['#1E1B4B', '#EA580C', '#FACC15', '#FFFBEB'],
    paletteLabel: 'Chàm đêm trăng · Cam đèn lồng · Vàng rằm · Kem',
    particleSymbols: ['🏮', '★', '✦', '🌙'],
    particleColors: ['#FACC15', '#FB923C', '#FDE047', '#EF4444'],
    topGarlandColors: ['#F59E0B', '#EF4444', '#FACC15', '#4338CA'],
  },
  womens_day_oct: {
    id: 'womens_day_oct',
    name: 'Ngày Phụ Nữ Việt Nam (20/10)',
    shortName: 'Phụ nữ VN 20/10',
    dateLabel: '18/10 – 21/10',
    greetingTitle: 'Chúc Mừng Ngày Phụ Nữ Việt Nam 20/10!',
    greetingSubtitle: 'Gửi ngàn đóa hoa hồng thắm tri ân các Cô giáo, Mẹ và các bạn nữ tài năng tại SteamLab TL!',
    animationKind: 'womens_roses',
    bannerGradientClass: 'from-[#BE123C] via-[#DB2777] to-[#EA580C]',
    accentHex: '#E11D48',
    secondaryHex: '#EA580C',
    paletteSwatches: ['#E11D48', '#F472B6', '#FFF5F7', '#F59E0B'],
    paletteLabel: 'Đỏ hồng nhung · Hồng sen · Trắng · Vàng dịu',
    particleSymbols: ['🌹', '🌸', '✿', '♥'],
    particleColors: ['#FB7185', '#F472B6', '#FDE047', '#FBCFE8'],
    topGarlandColors: ['#E11D48', '#EC4899', '#F59E0B', '#F9A8D4'],
  },
  halloween: {
    id: 'halloween',
    name: 'Lễ Hội Halloween (31/10)',
    shortName: 'Halloween 31/10',
    dateLabel: '26/10 – 01/11',
    greetingTitle: 'Happy Halloween · Săn Kẹo & Xu Bí Ẩn!',
    greetingSubtitle: 'Sắc Tím huyền bí – Cam bí ngô – Nâu gỗ cổ tích — Cùng giải câu đố lập trình siêu thú vị!',
    animationKind: 'halloween_spooky_cute',
    bannerGradientClass: 'from-[#3B0764] via-[#6D28D9] to-[#EA580C]',
    accentHex: '#EA580C',
    secondaryHex: '#6D28D9',
    paletteSwatches: ['#581C87', '#EA580C', '#78350F', '#FACC15'],
    paletteLabel: 'Tím huyền bí · Cam bí ngô · Nâu cổ tích · Vàng nến',
    particleSymbols: ['🎃', '🦇', '✦', '🍬'],
    particleColors: ['#FB923C', '#A78BFA', '#FACC15', '#F472B6'],
    topGarlandColors: ['#EA580C', '#7C3AED', '#FACC15', '#581C87'],
  },
  teachers_day: {
    id: 'teachers_day',
    name: 'Ngày Nhà Giáo Việt Nam (20/11)',
    shortName: 'Nhà giáo VN 20/11',
    dateLabel: '15/11 – 22/11',
    greetingTitle: 'Chúc Mừng Ngày Nhà Giáo Việt Nam 20/11!',
    greetingSubtitle: 'Sắc Xanh bảng lớp – Vàng hướng dương – Nâu bục giảng – Đỏ hoa điểm 10 tri ân Thầy Cô!',
    animationKind: 'teachers_sunflowers',
    bannerGradientClass: 'from-[#115E59] via-[#B45309] to-[#BE123C]',
    accentHex: '#B45309',
    secondaryHex: '#115E59',
    paletteSwatches: ['#115E59', '#D97706', '#78350F', '#FFFBEB'],
    paletteLabel: 'Xanh bảng phấn · Vàng hướng dương · Nâu gỗ · Kem',
    particleSymbols: ['🌻', '🌹', '✦', '📖'],
    particleColors: ['#FACC15', '#FB923C', '#FB7185', '#FDE047'],
    topGarlandColors: ['#F59E0B', '#0F766E', '#EF4444', '#FACC15'],
  },
};

export const FESTIVAL_EVENT_LIST: FestivalThemeDefinition[] = [
  FESTIVAL_THEMES.christmas,
  FESTIVAL_THEMES.tet,
  FESTIVAL_THEMES.mid_autumn,
  FESTIVAL_THEMES.teachers_day,
  FESTIVAL_THEMES.national_day,
  FESTIVAL_THEMES.reunification,
  FESTIVAL_THEMES.hung_kings,
  FESTIVAL_THEMES.childrens_day,
  FESTIVAL_THEMES.back_to_school,
  FESTIVAL_THEMES.womens_day_march,
  FESTIVAL_THEMES.womens_day_oct,
  FESTIVAL_THEMES.halloween,
  FESTIVAL_THEMES.valentine,
  FESTIVAL_THEMES.default,
];

// Accurate Vietnam Lunar Calendar Solar Windows (YYYY-MM-DD, GMT+7) for 2025–2030
interface LunarHolidayRange {
  eventId: 'tet' | 'hung_kings' | 'mid_autumn';
  start: string;
  end: string;
}

const VIETNAM_LUNAR_RANGES: LunarHolidayRange[] = [
  // 2025
  { eventId: 'tet', start: '2025-01-22', end: '2025-02-07' },
  { eventId: 'hung_kings', start: '2025-04-05', end: '2025-04-08' },
  { eventId: 'mid_autumn', start: '2025-10-01', end: '2025-10-07' },
  // 2026
  { eventId: 'tet', start: '2026-02-10', end: '2026-02-26' },
  { eventId: 'hung_kings', start: '2026-04-24', end: '2026-04-27' },
  { eventId: 'mid_autumn', start: '2026-09-20', end: '2026-09-26' },
  // 2027
  { eventId: 'tet', start: '2027-01-30', end: '2027-02-15' },
  { eventId: 'hung_kings', start: '2027-04-14', end: '2027-04-17' },
  { eventId: 'mid_autumn', start: '2027-09-10', end: '2027-09-16' },
  // 2028
  { eventId: 'tet', start: '2028-01-19', end: '2028-02-04' },
  { eventId: 'hung_kings', start: '2028-04-02', end: '2028-04-05' },
  { eventId: 'mid_autumn', start: '2028-09-28', end: '2028-10-04' },
  // 2029
  { eventId: 'tet', start: '2029-02-06', end: '2029-02-22' },
  { eventId: 'hung_kings', start: '2029-04-21', end: '2029-04-24' },
  { eventId: 'mid_autumn', start: '2029-09-17', end: '2029-09-23' },
  // 2030
  { eventId: 'tet', start: '2030-01-27', end: '2030-02-12' },
  { eventId: 'hung_kings', start: '2030-04-10', end: '2030-04-13' },
  { eventId: 'mid_autumn', start: '2030-09-07', end: '2030-09-13' },
];

export function normalizeFestivalSelection(raw: unknown): FestivalThemeSelection {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'auto') return 'auto';
  if (val in FESTIVAL_THEMES) return val as FestivalEventId;
  return 'auto';
}

/**
 * Resolves the active Vietnamese festival based on GMT+7 calendar date.
 */
export function detectVietnamFestivalForDate(now: Date = new Date()): FestivalEventId {
  const dateKey = getGmt7DateKey(now); // YYYY-MM-DD
  const mmdd = dateKey.slice(5); // MM-DD

  // 1) Check Lunar Holidays first (Tết, Giỗ Tổ Hùng Vương, Trung Thu)
  for (const range of VIETNAM_LUNAR_RANGES) {
    if (dateKey >= range.start && dateKey <= range.end) {
      return range.eventId;
    }
  }

  // 2) Solar Vietnamese & Seasonal Holidays
  if (mmdd >= '12-01' && mmdd <= '12-26') return 'christmas';
  if (mmdd >= '11-15' && mmdd <= '11-22') return 'teachers_day';
  if (mmdd >= '10-26' || (mmdd >= '11-01' && mmdd <= '11-01')) {
    if (mmdd >= '10-26' && mmdd <= '11-01') return 'halloween';
  }
  if (mmdd >= '10-18' && mmdd <= '10-21') return 'womens_day_oct';
  if (mmdd >= '09-04' && mmdd <= '09-08') return 'back_to_school';
  if (mmdd >= '08-30' && mmdd <= '09-03') return 'national_day';
  if (mmdd >= '05-29' && mmdd <= '06-02') return 'childrens_day';
  if (mmdd >= '04-28' && mmdd <= '05-02') return 'reunification';
  if (mmdd >= '03-06' && mmdd <= '03-09') return 'womens_day_march';
  if (mmdd >= '02-12' && mmdd <= '02-15') return 'valentine';

  return 'default';
}

export function resolveActiveFestivalTheme(
  selection: FestivalThemeSelection,
  now: Date = new Date()
): FestivalThemeDefinition {
  const resolvedId: FestivalEventId =
    selection === 'auto' ? detectVietnamFestivalForDate(now) : selection;
  return FESTIVAL_THEMES[resolvedId] ?? FESTIVAL_THEMES.default;
}

export interface FestivalConfigPayload {
  globalTheme: FestivalThemeSelection;
  updatedAt?: string;
  updatedBy?: string;
}
