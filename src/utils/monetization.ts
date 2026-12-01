import { AvatarId, CourseSubject, GuestUsageState, UserRole } from '../types/exam';

export const GUEST_QUOTAS = {
  MAX_EXAM_TRIALS: 2,
  MAX_QUESTIONS_PER_EXAM: 5,
  MAX_AI_MESSAGES: 5,
  MAX_CURRICULUM_LESSONS: 3,
} as const;

export const GUEST_STORAGE_KEY = 'hkico_guest_usage_v1';

export const DEFAULT_WELCOME_COINS = 120;
export const DEFAULT_WELCOME_AI_CREDITS = 5;
export const MAX_COIN_BALANCE = 1_000_000;

export interface Store3DAvatarOffer {
  id: AvatarId;
  name: string;
  rarity: 'rare' | 'epic' | 'legendary' | 'mythic';
  rarityLabel: string;
  priceCoins: number;
  tagline: string;
  accentGradient: string;
}

export const EXCLUSIVE_3D_AVATAR_OFFERS: Store3DAvatarOffer[] = [
  {
    id: 'mecha_fox_3d',
    name: 'Mecha Fox 3D',
    rarity: 'rare',
    rarityLabel: 'Hiếm · Cyber Tier',
    priceCoins: 120,
    tagline: 'Cáo cơ khí phản xạ siêu nhanh với kính quang học cam.',
    accentGradient: 'from-orange-500 to-amber-500',
  },
  {
    id: 'cyber_owl_3d',
    name: 'Cyber Owl 3D',
    rarity: 'rare',
    rarityLabel: 'Hiếm · Optic Tier',
    priceCoins: 180,
    tagline: 'Cú công nghệ quét ma trận thuật toán Blockly & Scratch.',
    accentGradient: 'from-sky-500 to-indigo-600',
  },
  {
    id: 'astro_panda_3d',
    name: 'Astro Panda 3D',
    rarity: 'epic',
    rarityLabel: 'Sử thi · Space Tier',
    priceCoins: 240,
    tagline: 'Phi hành gia Gấu Trúc với mũ kính không gian phản chiếu 3D.',
    accentGradient: 'from-indigo-500 to-violet-600',
  },
  {
    id: 'quantum_bot_3d',
    name: 'Quantum Bot 3D',
    rarity: 'epic',
    rarityLabel: 'Sử thi · Core Tier',
    priceCoins: 300,
    tagline: 'Robot lõi lượng tử đồng hành cùng thí sinh vòng Chung kết.',
    accentGradient: 'from-cyan-500 to-teal-600',
  },
  {
    id: 'dragon_coder_3d',
    name: 'Dragon Coder 3D',
    rarity: 'legendary',
    rarityLabel: 'Huyền thoại · Dragon Tier',
    priceCoins: 420,
    tagline: 'Rồng Lập trình vảy ngọc lục bảo chuyên trị bài toán Python khó.',
    accentGradient: 'from-emerald-500 to-teal-700',
  },
  {
    id: 'holo_champion_3d',
    name: 'Holo Champion 3D',
    rarity: 'mythic',
    rarityLabel: 'Thần thoại · Gold HKICO',
    priceCoins: 550,
    tagline: 'Chiến binh Vàng HKICO với vương miện Hologram danh giá.',
    accentGradient: 'from-amber-500 via-yellow-500 to-orange-600',
  },
];

export const EXCLUSIVE_3D_AVATAR_MAP = new Map<AvatarId, Store3DAvatarOffer>(
  EXCLUSIVE_3D_AVATAR_OFFERS.map((item) => [item.id, item])
);

export interface CourseUnlockOffer {
  subject: CourseSubject;
  title: string;
  subtitle: string;
  priceCoins: number;
  highlight: string;
}

export const COURSE_UNLOCK_OFFERS: CourseUnlockOffer[] = [
  {
    subject: 'scratch',
    title: 'Mở khóa toàn bộ HKICO Scratch',
    subtitle: 'Full bộ đề Scratch Quốc tế + Chuyên đề ảnh thật + AI giải đề',
    priceCoins: 500,
    highlight: 'Phù hợp Khối Tiểu học & Khối A',
  },
  {
    subject: 'blockly',
    title: 'Mở khóa toàn bộ HKICO Blockly',
    subtitle: 'Full kho đề Blockly Quốc gia/Quốc tế + Trạm phản xạ đồ họa thật',
    priceCoins: 500,
    highlight: 'Trọng tâm Tư duy thuật toán',
  },
  {
    subject: 'python',
    title: 'Mở khóa toàn bộ HKICO Python',
    subtitle: 'Bộ đề Python nâng cao + Debug từng dòng + Lộ trình Olympic',
    priceCoins: 650,
    highlight: 'Chuẩn bị Huy chương Vàng Quốc tế',
  },
];

export interface AiProPackOffer {
  id: string;
  title: string;
  credits: number;
  priceCoins: number;
  note: string;
}

export const AI_PRO_PACK_OFFERS: AiProPackOffer[] = [
  {
    id: 'ai_pack_20',
    title: 'Gói 20 lượt AI Tutor Pro',
    credits: 20,
    priceCoins: 90,
    note: 'Hỏi sâu kèm ảnh đề & gợi ý từng bước không giới hạn độ dài.',
  },
  {
    id: 'ai_pack_50',
    title: 'Gói 50 lượt AI Tutor Pro',
    credits: 50,
    priceCoins: 200,
    note: 'Tiết kiệm 12% Xu · Phù hợp luyện nước rút trước kỳ thi.',
  },
];

export interface CoinTopUpPackage {
  id: string;
  title: string;
  coins: number;
  bonusCoins: number;
  priceVnd: number;
  badge: string;
  description: string;
}

export const COIN_TOPUP_PACKAGES: CoinTopUpPackage[] = [
  {
    id: 'starter_500',
    title: 'Gói Khởi Động',
    coins: 500,
    bonusCoins: 0,
    priceVnd: 49_000,
    badge: 'Thử nghiệm',
    description: 'Đủ mở khóa ngay 1 Môn học hoặc 2–3 Avatar 3D độc quyền.',
  },
  {
    id: 'conqueror_1500',
    title: 'Gói Chinh Phục',
    coins: 1500,
    bonusCoins: 200,
    priceVnd: 119_000,
    badge: 'Phổ biến nhất',
    description: 'Tổng 1.700 Xu · Mở cả 3 môn HKICO hoặc sưu tầm trọn bộ Avatar 3D.',
  },
  {
    id: 'champion_3500',
    title: 'Gói Quán Quân Toàn Diện',
    coins: 3500,
    bonusCoins: 700,
    priceVnd: 249_000,
    badge: 'Siêu tiết kiệm',
    description: 'Tổng 4.200 Xu · Full môn + Full 3D Avatar + AI Tutor dài hạn.',
  },
];

export function formatVnd(amount: number): string {
  return `${Math.max(0, Math.round(amount)).toLocaleString('vi-VN')}đ`;
}

export function createEmptyGuestUsage(): GuestUsageState {
  return {
    examsUsed: 0,
    aiMessagesUsed: 0,
    curriculumLessonsOpened: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function loadGuestUsage(): GuestUsageState {
  if (typeof window === 'undefined') return createEmptyGuestUsage();
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return createEmptyGuestUsage();
    const parsed = JSON.parse(raw) as Partial<GuestUsageState>;
    return {
      examsUsed: Math.max(0, Math.min(99, Number(parsed.examsUsed) || 0)),
      aiMessagesUsed: Math.max(0, Math.min(99, Number(parsed.aiMessagesUsed) || 0)),
      curriculumLessonsOpened: Array.isArray(parsed.curriculumLessonsOpened)
        ? parsed.curriculumLessonsOpened
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .slice(0, 20)
        : [],
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string'
          ? parsed.lastUpdatedAt
          : new Date().toISOString(),
    };
  } catch {
    return createEmptyGuestUsage();
  }
}

export function saveGuestUsage(usage: GuestUsageState): GuestUsageState {
  const next: GuestUsageState = {
    examsUsed: Math.max(0, Math.round(usage.examsUsed)),
    aiMessagesUsed: Math.max(0, Math.round(usage.aiMessagesUsed)),
    curriculumLessonsOpened: Array.from(new Set(usage.curriculumLessonsOpened)).slice(0, 20),
    lastUpdatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function getGuestRemainingQuotas(usage: GuestUsageState) {
  return {
    examsRemaining: Math.max(0, GUEST_QUOTAS.MAX_EXAM_TRIALS - usage.examsUsed),
    aiMessagesRemaining: Math.max(0, GUEST_QUOTAS.MAX_AI_MESSAGES - usage.aiMessagesUsed),
    lessonsRemaining: Math.max(
      0,
      GUEST_QUOTAS.MAX_CURRICULUM_LESSONS - usage.curriculumLessonsOpened.length
    ),
  };
}

export function canGuestOpenLesson(usage: GuestUsageState, lessonKey: string): boolean {
  if (usage.curriculumLessonsOpened.includes(lessonKey)) return true;
  return usage.curriculumLessonsOpened.length < GUEST_QUOTAS.MAX_CURRICULUM_LESSONS;
}

export function isAvatarFreeForRole(avatarId: AvatarId): boolean {
  return !EXCLUSIVE_3D_AVATAR_MAP.has(avatarId);
}

export function isAvatarUnlocked(
  avatarId: AvatarId,
  unlockedAvatars: readonly AvatarId[] | undefined,
  role: UserRole = 'student'
): boolean {
  if (role === 'superadmin') return true;
  if (isAvatarFreeForRole(avatarId)) return true;
  return Array.isArray(unlockedAvatars) && unlockedAvatars.includes(avatarId);
}

export function calculateExamCoinReward(params: {
  accuracyPercent: number;
  answeredCount: number;
  mode: 'mock' | 'practice' | 'weak_drill';
}): number {
  const { accuracyPercent, answeredCount, mode } = params;
  if (answeredCount <= 0) return 0;
  const base = mode === 'mock' ? 25 : mode === 'weak_drill' ? 15 : 18;
  const accuracyBonus =
    accuracyPercent >= 90 ? 30 : accuracyPercent >= 75 ? 20 : accuracyPercent >= 50 ? 10 : 5;
  const effortBonus = Math.min(15, Math.floor(answeredCount / 4) * 3);
  return base + accuracyBonus + effortBonus;
}

export type WalletMutationResult =
  | {
      ok: true;
      coinBalance: number;
      unlockedSubjects: CourseSubject[];
      unlockedAvatars: AvatarId[];
      aiProCredits: number;
      messageVi: string;
    }
  | {
      ok: false;
      errorVi: string;
    };

export function unlockAvatarWithCoins(params: {
  avatarId: AvatarId;
  coinBalance: number;
  unlockedAvatars: readonly AvatarId[];
  unlockedSubjects: readonly CourseSubject[];
  aiProCredits: number;
}): WalletMutationResult {
  const offer = EXCLUSIVE_3D_AVATAR_MAP.get(params.avatarId);
  if (!offer) {
    return { ok: false, errorVi: 'Avatar này đã mở miễn phí mặc định.' };
  }
  if (params.unlockedAvatars.includes(params.avatarId)) {
    return { ok: false, errorVi: `Bạn đã sở hữu ${offer.name} rồi.` };
  }
  if (params.coinBalance < offer.priceCoins) {
    return {
      ok: false,
      errorVi: `Cần ${offer.priceCoins} Xu để mở khóa ${offer.name} (bạn đang có ${params.coinBalance} Xu).`,
    };
  }
  return {
    ok: true,
    coinBalance: params.coinBalance - offer.priceCoins,
    unlockedAvatars: Array.from(new Set([...params.unlockedAvatars, params.avatarId])),
    unlockedSubjects: [...params.unlockedSubjects],
    aiProCredits: params.aiProCredits,
    messageVi: `Đã mở khóa thành công ${offer.name}!`,
  };
}

export function unlockSubjectWithCoins(params: {
  subject: CourseSubject;
  coinBalance: number;
  currentAllowedSubjects: readonly CourseSubject[];
  unlockedSubjects: readonly CourseSubject[];
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
}): WalletMutationResult {
  const offer = COURSE_UNLOCK_OFFERS.find((item) => item.subject === params.subject);
  if (!offer) {
    return { ok: false, errorVi: 'Không tìm thấy gói khóa học.' };
  }
  if (
    params.currentAllowedSubjects.includes(params.subject) ||
    params.unlockedSubjects.includes(params.subject)
  ) {
    return { ok: false, errorVi: `Môn ${params.subject.toUpperCase()} đã được mở trên tài khoản của bạn.` };
  }
  if (params.coinBalance < offer.priceCoins) {
    return {
      ok: false,
      errorVi: `Cần ${offer.priceCoins} Xu để mở khóa môn ${params.subject.toUpperCase()} (hiện có ${params.coinBalance} Xu).`,
    };
  }
  return {
    ok: true,
    coinBalance: params.coinBalance - offer.priceCoins,
    unlockedSubjects: Array.from(new Set([...params.unlockedSubjects, params.subject])),
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: params.aiProCredits,
    messageVi: `Đã mở khóa toàn bộ lộ trình & kho đề HKICO ${params.subject.toUpperCase()}!`,
  };
}

export function buyAiProPackWithCoins(params: {
  packId: string;
  coinBalance: number;
  unlockedSubjects: readonly CourseSubject[];
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
}): WalletMutationResult {
  const pack = AI_PRO_PACK_OFFERS.find((p) => p.id === params.packId);
  if (!pack) {
    return { ok: false, errorVi: 'Gói AI Tutor Pro không tồn tại.' };
  }
  if (params.coinBalance < pack.priceCoins) {
    return {
      ok: false,
      errorVi: `Cần ${pack.priceCoins} Xu để đổi ${pack.title} (hiện có ${params.coinBalance} Xu).`,
    };
  }
  return {
    ok: true,
    coinBalance: params.coinBalance - pack.priceCoins,
    unlockedSubjects: [...params.unlockedSubjects],
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: Math.min(10_000, params.aiProCredits + pack.credits),
    messageVi: `Đã cộng +${pack.credits} lượt AI Tutor Pro vào tài khoản!`,
  };
}

export function applyCoinTopUpPackage(params: {
  packageId: string;
  coinBalance: number;
  unlockedSubjects: readonly CourseSubject[];
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
}): WalletMutationResult {
  const pkg = COIN_TOPUP_PACKAGES.find((p) => p.id === params.packageId);
  if (!pkg) {
    return { ok: false, errorVi: 'Gói nạp Xu không hợp lệ.' };
  }
  const totalAdded = pkg.coins + pkg.bonusCoins;
  return {
    ok: true,
    coinBalance: Math.min(MAX_COIN_BALANCE, params.coinBalance + totalAdded),
    unlockedSubjects: [...params.unlockedSubjects],
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: params.aiProCredits,
    messageVi: `Đã nạp +${totalAdded.toLocaleString('vi-VN')} Xu HKICO từ ${pkg.title}!`,
  };
}
