import {
  AvatarId,
  CourseSubject,
  EconomyPricingConfig,
  GuestUsageState,
  PaymentAutoUnlockMode,
  PaymentOrder,
  PaymentPassPlanChoice,
  SubjectPassMap,
  UserRole,
} from '../types/exam';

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
export const DEFAULT_REFERRAL_BONUS_COINS = 25;

// Daily & Weekly Xu Reset Economy (GMT+7 / Asia/Ho_Chi_Minh)
export const GMT7_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAILY_REFILL_TRIGGER_BELOW = 30;
export const DAILY_REFILL_AMOUNT = 20;
export const DAILY_REFILL_CAP = 30;
export const WEEKLY_BONUS_AMOUNT = 60;
export const WEEKLY_FLOOR_TARGET = 100;

export interface Store3DAvatarOffer {
  id: AvatarId;
  name: string;
  rarity: 'rare' | 'epic' | 'legendary' | 'mythic';
  rarityLabel: string;
  priceCoins: number;
  tagline: string;
  accentGradient: string;
  collectionTag?: 'kid' | 'pro';
}

export const KID_MYSTERY_GIFT_PRICE_COINS = 95;
export const KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS = 15;

export const EXCLUSIVE_3D_AVATAR_OFFERS: Store3DAvatarOffer[] = [
  {
    id: 'kid_ninja_3d',
    name: 'Code Ninja Nhí 3D',
    rarity: 'rare',
    rarityLabel: 'Kid Fun · 3D Clay',
    priceCoins: 80,
    tagline: 'Ninja nhí đeo băng đô LED xanh cực ngầu, giải thuật siêu tốc!',
    accentGradient: 'from-sky-500 to-cyan-500',
    collectionTag: 'kid',
  },
  {
    id: 'kid_dino_3d',
    name: 'Dino Blockly 3D',
    rarity: 'rare',
    rarityLabel: 'Kid Fun · 3D Clay',
    priceCoins: 100,
    tagline: 'Khủng long con đeo kính cam mê lắp ghép khối lệnh Blockly.',
    accentGradient: 'from-emerald-500 to-teal-500',
    collectionTag: 'kid',
  },
  {
    id: 'kid_unicorn_3d',
    name: 'Kỳ Lân Sáng Tạo 3D',
    rarity: 'epic',
    rarityLabel: 'Kid Star · 3D Pastel',
    priceCoins: 140,
    tagline: 'Kỳ lân cầu vồng lấp lánh tỏa sáng trong sân chơi Scratch!',
    accentGradient: 'from-pink-500 via-fuchsia-500 to-violet-500',
    collectionTag: 'kid',
  },
  {
    id: 'kid_shiba_3d',
    name: 'Shiba Siêu Sao 3D',
    rarity: 'epic',
    rarityLabel: 'Kid Star · 3D Clay',
    priceCoins: 160,
    tagline: 'Cún Shiba đeo tai nghe gaming & huy hiệu ngôi sao Vàng.',
    accentGradient: 'from-amber-500 to-orange-500',
    collectionTag: 'kid',
  },
  {
    id: 'kid_astronaut_3d',
    name: 'Phi Hành Gia Nhí 3D',
    rarity: 'legendary',
    rarityLabel: 'Kid Hero · 3D Space',
    priceCoins: 220,
    tagline: 'Nhà thám hiểm vũ trụ nhí với mũ kính phi thuyền phản quang.',
    accentGradient: 'from-indigo-500 via-blue-600 to-cyan-500',
    collectionTag: 'kid',
  },
  {
    id: 'kid_phoenix_3d',
    name: 'Phượng Hoàng Lửa 3D',
    rarity: 'mythic',
    rarityLabel: 'Legend Kid · 3D Mythic',
    priceCoins: 360,
    tagline: 'Linh thú Phượng Hoàng rực sáng chinh phục Huy chương Vàng!',
    accentGradient: 'from-orange-500 via-rose-500 to-amber-500',
    collectionTag: 'kid',
  },
  {
    id: 'mecha_fox_3d',
    name: 'Mecha Fox 3D',
    rarity: 'rare',
    rarityLabel: 'Hiếm · Cyber Tier',
    priceCoins: 120,
    tagline: 'Cáo cơ khí phản xạ siêu nhanh với kính quang học cam.',
    accentGradient: 'from-orange-500 to-amber-500',
    collectionTag: 'pro',
  },
  {
    id: 'cyber_owl_3d',
    name: 'Cyber Owl 3D',
    rarity: 'rare',
    rarityLabel: 'Hiếm · Optic Tier',
    priceCoins: 180,
    tagline: 'Cú công nghệ quét ma trận thuật toán Blockly & Scratch.',
    accentGradient: 'from-sky-500 to-indigo-600',
    collectionTag: 'pro',
  },
  {
    id: 'astro_panda_3d',
    name: 'Astro Panda 3D',
    rarity: 'epic',
    rarityLabel: 'Sử thi · Space Tier',
    priceCoins: 240,
    tagline: 'Phi hành gia Gấu Trúc với mũ kính không gian phản chiếu 3D.',
    accentGradient: 'from-indigo-500 to-violet-600',
    collectionTag: 'pro',
  },
  {
    id: 'quantum_bot_3d',
    name: 'Quantum Bot 3D',
    rarity: 'epic',
    rarityLabel: 'Sử thi · Core Tier',
    priceCoins: 300,
    tagline: 'Robot lõi lượng tử đồng hành cùng thí sinh vòng Chung kết.',
    accentGradient: 'from-cyan-500 to-teal-600',
    collectionTag: 'pro',
  },
  {
    id: 'dragon_coder_3d',
    name: 'Dragon Coder 3D',
    rarity: 'legendary',
    rarityLabel: 'Huyền thoại · Dragon Tier',
    priceCoins: 420,
    tagline: 'Rồng Lập trình vảy ngọc lục bảo chuyên trị bài toán Python khó.',
    accentGradient: 'from-emerald-500 to-teal-700',
    collectionTag: 'pro',
  },
  {
    id: 'holo_champion_3d',
    name: 'Holo Champion 3D',
    rarity: 'mythic',
    rarityLabel: 'Thần thoại · Gold HKICO',
    priceCoins: 550,
    tagline: 'Chiến binh Vàng HKICO với vương miện Hologram danh giá.',
    accentGradient: 'from-amber-500 via-yellow-500 to-orange-600',
    collectionTag: 'pro',
  },
];

export const EXCLUSIVE_3D_AVATAR_MAP = new Map<AvatarId, Store3DAvatarOffer>(
  EXCLUSIVE_3D_AVATAR_OFFERS.map((item) => [item.id, item])
);

export type PracticePassPlanId = 'pass_24h' | 'pass_7d' | 'pass_30d' | 'pass_90d' | 'pass_365d';

export interface PracticePassTier {
  planId: PracticePassPlanId;
  label: string;
  durationHours: number;
  durationBadge: string;
  priceCoins: number;
  description: string;
  savingsBadge?: string;
}

export const PRACTICE_PASS_TIERS: PracticePassTier[] = [
  {
    planId: 'pass_24h',
    label: 'Thẻ Ôn Tập 24 Giờ',
    durationHours: 24,
    durationBadge: '24 giờ',
    priceCoins: 90,
    description:
      'Mở khóa nhanh kho đề luyện tập & trình xem tài liệu bảo vệ trực tuyến trong 24 giờ.',
  },
  {
    planId: 'pass_7d',
    label: 'Gói Trải Nghiệm 7 Ngày',
    durationHours: 24 * 7,
    durationBadge: '7 ngày',
    priceCoins: 260,
    description:
      'Phù hợp học thử 2 buổi/tuần, luyện trộn đề & xem giáo trình trên web suốt 7 ngày.',
  },
  {
    planId: 'pass_30d',
    label: 'Gói Tăng Tốc 30 Ngày',
    durationHours: 24 * 30,
    durationBadge: '30 ngày',
    priceCoins: 590,
    description:
      'Đồng hành trọn 1 tháng (~8 buổi luyện tập tại nhà) cùng kho đề & tài liệu HKICO.',
    savingsBadge: '-47% / ngày',
  },
  {
    planId: 'pass_90d',
    label: 'Gói Học Kỳ 90 Ngày',
    durationHours: 24 * 90,
    durationBadge: '90 ngày',
    priceCoins: 990,
    description:
      'Lộ trình trọn 1 Học kỳ 3 tháng (~24 buổi học 2 buổi/tuần), tối ưu giữ nhịp ôn thi.',
    savingsBadge: 'Học kỳ · -70%',
  },
  {
    planId: 'pass_365d',
    label: 'Gói Trọn Năm Mùa Giải',
    durationHours: 24 * 365,
    durationBadge: '365 ngày',
    priceCoins: 1990,
    description:
      'An tâm luyện thi suốt 1 năm học trọn mùa giải HKICO (~100 buổi), chỉ ~5,5 Xu/ngày.',
    savingsBadge: 'Trọn năm · Hời nhất',
  },
];

export interface SubjectPracticeCatalogEntry {
  subject: CourseSubject;
  title: string;
  subtitle: string;
  highlight: string;
}

export const SUBJECT_PASS_CATALOG: SubjectPracticeCatalogEntry[] = [
  {
    subject: 'scratch',
    title: 'Thẻ Luyện Đề HKICO Scratch',
    subtitle: 'Full bộ đề Scratch Quốc tế + Chuyên đề ảnh thật + Trình xem tài liệu bảo vệ trên web',
    highlight: 'Phù hợp Khối Tiểu học & Khối A',
  },
  {
    subject: 'blockly',
    title: 'Thẻ Luyện Đề HKICO Blockly',
    subtitle: 'Full kho đề Blockly Quốc gia/Quốc tế + Trạm phản xạ đồ họa thật + Giáo trình online',
    highlight: 'Trọng tâm Tư duy thuật toán',
  },
  {
    subject: 'python',
    title: 'Thẻ Luyện Đề HKICO Python',
    subtitle: 'Bộ đề Python nâng cao + Debug từng dòng + Lộ trình Olympic bảo vệ bản quyền',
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
    id: 'ai_pack_5',
    title: 'Gói Dùng Nhanh 5 lượt AI Tutor Pro',
    credits: 5,
    priceCoins: 40,
    note: 'Phù hợp hỏi nhanh lời giải chi tiết bằng Xu miễn phí nhận mỗi ngày.',
  },
  {
    id: 'ai_pack_20',
    title: 'Gói 20 lượt AI Tutor Pro',
    credits: 20,
    priceCoins: 140,
    note: 'Hỏi sâu kèm ảnh đề & gợi ý từng bước không giới hạn độ dài.',
  },
  {
    id: 'ai_pack_50',
    title: 'Gói 50 lượt AI Tutor Pro',
    credits: 50,
    priceCoins: 320,
    note: 'Tiết kiệm Xu · Phù hợp luyện nước rút & duy trì AI Tutor Pro.',
  },
];

export interface CoinTopUpPackage {
  id: 'starter_300' | 'conqueror_900' | 'champion_2200';
  title: string;
  coins: number;
  bonusCoins: number;
  priceVnd: number;
  badge: string;
  description: string;
}

export const COIN_TOPUP_PACKAGES: CoinTopUpPackage[] = [
  {
    id: 'starter_300',
    title: 'Gói Khởi Động',
    coins: 350,
    bonusCoins: 30,
    priceVnd: 49_000,
    badge: 'Trải nghiệm nhẹ ví',
    description: 'Tổng 380 Xu · Đủ mở Thẻ Trải Nghiệm 7 Ngày + AI Tutor Pro dùng ngay.',
  },
  {
    id: 'conqueror_900',
    title: 'Gói Tăng Tốc Học Kỳ',
    coins: 1000,
    bonusCoins: 180,
    priceVnd: 119_000,
    badge: 'Phổ biến · Đủ Học kỳ 90N',
    description: 'Tổng 1.180 Xu · Đủ mở Gói Học Kỳ 90 Ngày (3 tháng) + dư 190 Xu AI & Mascot.',
  },
  {
    id: 'champion_2200',
    title: 'Gói Quán Quân Trọn Năm',
    coins: 2500,
    bonusCoins: 500,
    priceVnd: 249_000,
    badge: 'Hời nhất · Tiết kiệm 36%',
    description: 'Tổng 3.000 Xu · Mở trọn 1 NĂM (365 ngày) + dư 1.010 Xu mở thêm môn & Mascot 3D.',
  },
];

export const DEFAULT_ECONOMY_PRICING: EconomyPricingConfig = {
  packages: COIN_TOPUP_PACKAGES.map((p) => ({
    id: p.id,
    title: p.title,
    coins: p.coins,
    bonusCoins: p.bonusCoins,
    priceVnd: p.priceVnd,
    badge: p.badge,
    description: p.description,
  })),
  passPricesCoins: {
    pass_24h: 90,
    pass_7d: 260,
    pass_30d: 590,
    pass_90d: 990,
    pass_365d: 1990,
  },
  aiPackPricesCoins: {
    ai_pack_5: 40,
    ai_pack_20: 140,
    ai_pack_50: 320,
  },
  referralBonusCoins: DEFAULT_REFERRAL_BONUS_COINS,
};

export function sanitizeEconomyPricing(raw: unknown): EconomyPricingConfig {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<EconomyPricingConfig>;
  const rawPackages = Array.isArray(input.packages) ? input.packages : [];

  const packages = COIN_TOPUP_PACKAGES.map((def) => {
    const match = rawPackages.find((p) => p && p.id === def.id);
    if (!match) {
      return {
        id: def.id,
        title: def.title,
        coins: def.coins,
        bonusCoins: def.bonusCoins,
        priceVnd: def.priceVnd,
        badge: def.badge,
        description: def.description,
      };
    }
    const coins =
      typeof match.coins === 'number' && Number.isFinite(match.coins)
        ? Math.max(10, Math.min(100_000, Math.round(match.coins)))
        : def.coins;
    const bonusCoins =
      typeof match.bonusCoins === 'number' && Number.isFinite(match.bonusCoins)
        ? Math.max(0, Math.min(100_000, Math.round(match.bonusCoins)))
        : def.bonusCoins;
    const priceVnd =
      typeof match.priceVnd === 'number' && Number.isFinite(match.priceVnd)
        ? Math.max(1_000, Math.min(100_000_000, Math.round(match.priceVnd)))
        : def.priceVnd;
    const title =
      typeof match.title === 'string' && match.title.trim().length > 0
        ? match.title.trim().slice(0, 80)
        : def.title;
    const total = coins + bonusCoins;
    return {
      id: def.id,
      title,
      coins,
      bonusCoins,
      priceVnd,
      badge: typeof match.badge === 'string' && match.badge.trim() ? match.badge.trim().slice(0, 32) : def.badge,
      description:
        typeof match.description === 'string' && match.description.trim()
          ? match.description.trim().slice(0, 180)
          : `Tổng ${total.toLocaleString('vi-VN')} Xu vào ví HKICO (${coins.toLocaleString('vi-VN')} + ${bonusCoins.toLocaleString('vi-VN')} thưởng).`,
    };
  });

  const rawPass = (input.passPricesCoins ?? {}) as Partial<EconomyPricingConfig['passPricesCoins']>;
  const clampCoin = (val: unknown, fallback: number, min = 10, max = 50_000) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(min, Math.min(max, Math.round(val)))
      : fallback;

  const rawAi = (input.aiPackPricesCoins ?? {}) as Partial<EconomyPricingConfig['aiPackPricesCoins']>;

  return {
    packages,
    passPricesCoins: {
      pass_24h: clampCoin(rawPass.pass_24h, DEFAULT_ECONOMY_PRICING.passPricesCoins.pass_24h),
      pass_7d: clampCoin(rawPass.pass_7d, DEFAULT_ECONOMY_PRICING.passPricesCoins.pass_7d),
      pass_30d: clampCoin(rawPass.pass_30d, DEFAULT_ECONOMY_PRICING.passPricesCoins.pass_30d),
      pass_90d: clampCoin(rawPass.pass_90d, DEFAULT_ECONOMY_PRICING.passPricesCoins.pass_90d ?? 990),
      pass_365d: clampCoin(rawPass.pass_365d, DEFAULT_ECONOMY_PRICING.passPricesCoins.pass_365d ?? 1990),
    },
    aiPackPricesCoins: {
      ai_pack_5: clampCoin(rawAi.ai_pack_5, DEFAULT_ECONOMY_PRICING.aiPackPricesCoins.ai_pack_5),
      ai_pack_20: clampCoin(rawAi.ai_pack_20, DEFAULT_ECONOMY_PRICING.aiPackPricesCoins.ai_pack_20),
      ai_pack_50: clampCoin(rawAi.ai_pack_50, DEFAULT_ECONOMY_PRICING.aiPackPricesCoins.ai_pack_50),
    },
    referralBonusCoins: clampCoin(
      input.referralBonusCoins,
      DEFAULT_REFERRAL_BONUS_COINS,
      5,
      1000
    ),
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : undefined,
  };
}

export function resolveCoinTopUpPackages(pricing?: EconomyPricingConfig | null): CoinTopUpPackage[] {
  if (!pricing) return COIN_TOPUP_PACKAGES;
  const clean = sanitizeEconomyPricing(pricing);
  return COIN_TOPUP_PACKAGES.map((def) => {
    const ov = clean.packages.find((p) => p.id === def.id);
    if (!ov) return def;
    return {
      ...def,
      title: ov.title,
      coins: ov.coins,
      bonusCoins: ov.bonusCoins,
      priceVnd: ov.priceVnd,
      badge: ov.badge ?? def.badge,
      description: `Tổng ${(ov.coins + ov.bonusCoins).toLocaleString('vi-VN')} Xu vào ví HKICO (${ov.coins.toLocaleString('vi-VN')} + ${ov.bonusCoins.toLocaleString('vi-VN')} Xu thưởng).`,
    };
  });
}

export function resolvePracticePassTiers(pricing?: EconomyPricingConfig | null): PracticePassTier[] {
  if (!pricing) return PRACTICE_PASS_TIERS;
  const clean = sanitizeEconomyPricing(pricing);
  return PRACTICE_PASS_TIERS.map((tier) => ({
    ...tier,
    priceCoins: clean.passPricesCoins[tier.planId] ?? tier.priceCoins,
  }));
}

export function resolveAiProPackOffers(pricing?: EconomyPricingConfig | null): AiProPackOffer[] {
  if (!pricing) return AI_PRO_PACK_OFFERS;
  const clean = sanitizeEconomyPricing(pricing);
  return AI_PRO_PACK_OFFERS.map((pack) => {
    const key = pack.id as keyof EconomyPricingConfig['aiPackPricesCoins'];
    const price = clean.aiPackPricesCoins[key];
    return typeof price === 'number' ? { ...pack, priceCoins: price } : pack;
  });
}

export function formatVnd(amount: number): string {
  return `${Math.max(0, Math.round(amount)).toLocaleString('vi-VN')}đ`;
}

export interface TopUpPackageValueMetric {
  packageId: CoinTopUpPackage['id'];
  totalCoins: number;
  vndPerCoin: number;
  starterVndPerCoin: number;
  savingsPercentVsStarter: number;
  bonusValueVnd: number;
  isBestValue: boolean;
  isPopular: boolean;
  perksVi: string[];
}

/**
 * Computes transparent value-comparison metrics across Xu top-up packages so
 * students & parents clearly see unit cost (đ/Xu), savings %, bonus VNĐ value,
 * and concrete long-term learning benefits.
 */
export function computeTopUpPackageValueMetrics(
  packages: readonly CoinTopUpPackage[],
  pricing?: EconomyPricingConfig | null
): Map<CoinTopUpPackage['id'], TopUpPackageValueMetric> {
  const tiers = resolvePracticePassTiers(pricing);
  const pass7 = tiers.find((t) => t.planId === 'pass_7d')?.priceCoins ?? 260;
  const pass90 = tiers.find((t) => t.planId === 'pass_90d')?.priceCoins ?? 990;
  const pass365 = tiers.find((t) => t.planId === 'pass_365d')?.priceCoins ?? 1990;
  const combo90 = getComboAllPassesCoinPrice('pass_90d', 3, pricing);

  const starter = packages[0];
  const starterTotal = starter ? Math.max(1, starter.coins + starter.bonusCoins) : 380;
  const starterVndPerCoin = starter ? starter.priceVnd / starterTotal : 49_000 / 380;

  let lowestVndPerCoin = Number.POSITIVE_INFINITY;
  let bestId: CoinTopUpPackage['id'] = 'champion_2200';
  for (const pkg of packages) {
    const total = Math.max(1, pkg.coins + pkg.bonusCoins);
    const rate = pkg.priceVnd / total;
    if (rate < lowestVndPerCoin) {
      lowestVndPerCoin = rate;
      bestId = pkg.id;
    }
  }

  const result = new Map<CoinTopUpPackage['id'], TopUpPackageValueMetric>();
  for (const pkg of packages) {
    const totalCoins = Math.max(1, pkg.coins + pkg.bonusCoins);
    const rawRate = pkg.priceVnd / totalCoins;
    const vndPerCoin = Math.round(rawRate);
    const savingsPercentVsStarter = Math.max(
      0,
      Math.round((1 - rawRate / Math.max(1, starterVndPerCoin)) * 100)
    );
    const bonusValueVnd = Math.round((pkg.bonusCoins * starterVndPerCoin) / 1000) * 1000;

    let perksVi: string[];
    if (pkg.id === 'starter_300') {
      const surplus = Math.max(0, totalCoins - pass7);
      perksVi = [
        `Mở ngay Thẻ Trải Nghiệm 7 ngày (${pass7} Xu) + dư ${surplus.toLocaleString('vi-VN')} Xu`,
        'Hoặc đổi hơn 40 lượt AI Tutor Pro giải chi tiết đề HKICO',
        'Cộng gộp cùng Xu điểm danh 7 ngày miễn phí để lên Thẻ 30 ngày',
      ];
    } else if (pkg.id === 'conqueror_900') {
      const surplus = Math.max(0, totalCoins - pass90);
      const vndPerDay90 = Math.round(pkg.priceVnd / 90 / 100) * 100;
      perksVi = [
        `Đủ mở ngay Gói Học Kỳ 90 ngày (${pass90.toLocaleString('vi-VN')} Xu) — chỉ ~${formatVnd(vndPerDay90)}/ngày`,
        `Phù hợp lịch học 2 buổi/tuần (~24 buổi) + dư ${surplus.toLocaleString('vi-VN')} Xu`,
        'Xu dư dùng đổi AI Tutor Pro hoặc mở khóa Mascot / Avatar 3D',
      ];
    } else {
      const surplusYear = Math.max(0, totalCoins - pass365);
      const surplusCombo90 = Math.max(0, totalCoins - combo90);
      const vndPerDay365 = Math.round(pkg.priceVnd / 365 / 50) * 50;
      perksVi = [
        `Mở trọn 1 NĂM Mùa Giải 365 ngày (${pass365.toLocaleString('vi-VN')} Xu) — chỉ ~${formatVnd(vndPerDay365)}/ngày!`,
        `Còn dư tới ${surplusYear.toLocaleString('vi-VN')} Xu mở thêm môn Học Kỳ 90 ngày thứ 2`,
        `Hoặc mở Combo 3 môn Học Kỳ 90 ngày (${combo90.toLocaleString('vi-VN')} Xu) + dư ${surplusCombo90.toLocaleString('vi-VN')} Xu`,
      ];
    }

    result.set(pkg.id, {
      packageId: pkg.id,
      totalCoins,
      vndPerCoin,
      starterVndPerCoin: Math.round(starterVndPerCoin),
      savingsPercentVsStarter,
      bonusValueVnd,
      isBestValue: pkg.id === bestId,
      isPopular: pkg.id === 'conqueror_900',
      perksVi,
    });
  }

  return result;
}

// --- GMT+7 Daily & Weekly Coin Reset Helpers ---

function toGmt7ShiftedDate(now: Date): Date {
  return new Date(now.getTime() + GMT7_OFFSET_MS);
}

/** Returns YYYY-MM-DD in GMT+7 (Asia/Ho_Chi_Minh). */
export function getGmt7DateKey(now: Date = new Date()): string {
  const shifted = toGmt7ShiftedDate(now);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns ISO week key YYYY-Www in GMT+7 (week starts Monday 00:00 GMT+7). */
export function getGmt7WeekKey(now: Date = new Date()): string {
  const shifted = toGmt7ShiftedDate(now);
  const target = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate())
  );
  const dayNr = (target.getUTCDay() + 6) % 7; // Monday = 0, Sunday = 6
  target.setUTCDate(target.getUTCDate() - dayNr + 3); // Nearest Thursday determines ISO week-year
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstDayNr = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNr + 3);
  const weekNum =
    1 +
    Math.round((target.getTime() - firstThursday.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return `${target.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

/** Returns UTC epoch ms for the next 00:00:00 GMT+7 boundary. */
export function getNextDailyResetMs(now: Date = new Date()): number {
  const shifted = toGmt7ShiftedDate(now);
  const nextMidnightShifted = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  return nextMidnightShifted - GMT7_OFFSET_MS;
}

/** Returns UTC epoch ms for the next Monday 00:00:00 GMT+7 boundary. */
export function getNextWeeklyResetMs(now: Date = new Date()): number {
  const shifted = toGmt7ShiftedDate(now);
  const daySinceMonday = (shifted.getUTCDay() + 6) % 7;
  const daysUntilNextMonday = 7 - daySinceMonday;
  const nextMondayShifted = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate() + daysUntilNextMonday,
    0,
    0,
    0,
    0
  );
  return nextMondayShifted - GMT7_OFFSET_MS;
}

export function formatCountdownDurationVi(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (days > 0) {
    return `${days} ngày ${hh}:${mm}:${ss}`;
  }
  return `${hh}:${mm}:${ss}`;
}

export interface CoinResetEvaluation {
  didChange: boolean;
  nextCoinBalance: number;
  dailyAdded: number;
  weeklyAdded: number;
  nextDailyKey: string;
  nextWeeklyKey: string;
  bannerVi: string | null;
}

/**
 * Evaluates GMT+7 daily refill (small recovery when balance < 30 Xu)
 * and weekly Xu bonus (larger weekly reset every Monday 00:00 GMT+7).
 */
export function evaluateAutomaticCoinResets(params: {
  coinBalance: number;
  lastDailyCoinResetKey?: string;
  lastWeeklyCoinResetKey?: string;
  now?: Date;
}): CoinResetEvaluation {
  const now = params.now ?? new Date();
  const todayKey = getGmt7DateKey(now);
  const weekKey = getGmt7WeekKey(now);
  let balance = Math.max(0, Math.min(MAX_COIN_BALANCE, Math.round(params.coinBalance)));

  const prevDaily = (params.lastDailyCoinResetKey ?? '').trim();
  const prevWeekly = (params.lastWeeklyCoinResetKey ?? '').trim();

  let dailyAdded = 0;
  let weeklyAdded = 0;

  const isDailyNew = prevDaily !== todayKey;
  const isWeeklyNew = prevWeekly !== weekKey;

  if (isWeeklyNew) {
    // Baseline legacy accounts cleanly if they have >= welcome balance and never tracked reset keys,
    // while still awarding weekly reset once a week or when low on Xu.
    if (!prevWeekly && balance >= DEFAULT_WELCOME_COINS) {
      // Establish baseline without extra immediate double bonus on first migration
    } else {
      const targetAfterWeekly = Math.max(
        WEEKLY_FLOOR_TARGET,
        balance + WEEKLY_BONUS_AMOUNT
      );
      const nextBal = Math.min(MAX_COIN_BALANCE, targetAfterWeekly);
      weeklyAdded = Math.max(0, nextBal - balance);
      balance = nextBal;
    }
  }

  if (isDailyNew) {
    if (balance < DAILY_REFILL_TRIGGER_BELOW) {
      const nextBal = Math.min(DAILY_REFILL_CAP, balance + DAILY_REFILL_AMOUNT);
      dailyAdded = Math.max(0, nextBal - balance);
      balance = nextBal;
    }
  }

  const didChange = isDailyNew || isWeeklyNew || dailyAdded > 0 || weeklyAdded > 0;
  let bannerVi: string | null = null;
  if (weeklyAdded > 0 && dailyAdded > 0) {
    bannerVi = `Reset tuần & hồi Xu ngày mới: Bạn nhận +${(weeklyAdded + dailyAdded).toLocaleString('vi-VN')} Xu HKICO (Số dư: ${balance.toLocaleString('vi-VN')} Xu).`;
  } else if (weeklyAdded > 0) {
    bannerVi = `Thưởng Reset tuần HKICO (Thứ 2): Bạn vừa nhận +${weeklyAdded.toLocaleString('vi-VN')} Xu vào ví (${balance.toLocaleString('vi-VN')} Xu).`;
  } else if (dailyAdded > 0) {
    bannerVi = `Hồi Xu hằng ngày (00:00 GMT+7): Ví Xu đã được hồi +${dailyAdded.toLocaleString('vi-VN')} Xu (Hiện có ${balance.toLocaleString('vi-VN')} Xu).`;
  }

  return {
    didChange,
    nextCoinBalance: balance,
    dailyAdded,
    weeklyAdded,
    nextDailyKey: todayKey,
    nextWeeklyKey: weekKey,
    bannerVi,
  };
}

// --- Timed Practice Pass Helpers ---

export function isSubjectPassActive(
  subjectPasses: SubjectPassMap | undefined,
  subject: CourseSubject,
  nowMs: number = Date.now()
): boolean {
  if (!subjectPasses) return false;
  const iso = subjectPasses[subject];
  if (typeof iso !== 'string' || !iso) return false;
  const expMs = Date.parse(iso);
  return Number.isFinite(expMs) && expMs > nowMs;
}

export function getActivePassSubjects(
  subjectPasses: SubjectPassMap | undefined,
  nowMs: number = Date.now()
): CourseSubject[] {
  if (!subjectPasses) return [];
  const valid: CourseSubject[] = ['scratch', 'blockly', 'python'];
  return valid.filter((subj) => isSubjectPassActive(subjectPasses, subj, nowMs));
}

export function getSubjectPassRemainingLabel(
  subjectPasses: SubjectPassMap | undefined,
  subject: CourseSubject,
  nowMs: number = Date.now()
): string | null {
  if (!subjectPasses) return null;
  const iso = subjectPasses[subject];
  if (!iso) return null;
  const expMs = Date.parse(iso);
  if (!Number.isFinite(expMs) || expMs <= nowMs) return null;
  return formatCountdownDurationVi(expMs - nowMs);
}

export function sanitizeSubjectPasses(raw: unknown): SubjectPassMap {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: SubjectPassMap = {};
  for (const subj of ['scratch', 'blockly', 'python'] as const) {
    const val = obj[subj];
    if (typeof val === 'string' && val.trim().length > 0 && val.trim().length <= 64) {
      const parsed = Date.parse(val);
      if (Number.isFinite(parsed)) {
        out[subj] = new Date(parsed).toISOString();
      }
    }
  }
  return out;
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
      subjectPasses: SubjectPassMap;
      unlockedAvatars: AvatarId[];
      aiProCredits: number;
      messageVi: string;
      rewardAvatarId?: AvatarId;
      bonusAiCredits?: number;
    }
  | {
      ok: false;
      errorVi: string;
    };

export function openKidMysteryGiftBox(params: {
  coinBalance: number;
  unlockedAvatars: readonly AvatarId[];
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
  aiProCredits: number;
  randomSeed?: number;
}): WalletMutationResult {
  if (params.coinBalance < KID_MYSTERY_GIFT_PRICE_COINS) {
    return {
      ok: false,
      errorVi: `Cần ${KID_MYSTERY_GIFT_PRICE_COINS} Xu để mở Hộp Quà 3D Bí Ẩn (bạn đang có ${params.coinBalance} Xu).`,
    };
  }

  const ownedSet = new Set(params.unlockedAvatars);
  const unownedOffers = EXCLUSIVE_3D_AVATAR_OFFERS.filter(
    (offer) => !ownedSet.has(offer.id)
  );

  if (unownedOffers.length === 0) {
    const nextAiCredits = Math.min(
      10000,
      params.aiProCredits + KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS
    );
    return {
      ok: true,
      coinBalance: params.coinBalance - KID_MYSTERY_GIFT_PRICE_COINS,
      unlockedAvatars: [...params.unlockedAvatars],
      unlockedSubjects: [...params.unlockedSubjects],
      subjectPasses: { ...(params.subjectPasses ?? {}) },
      aiProCredits: nextAiCredits,
      bonusAiCredits: KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS,
      messageVi: `Bạn đã sưu tầm trọn bộ Avatar 3D! Hộp Quà tặng thêm +${KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS} lượt AI Tutor Pro!`,
    };
  }

  const unownedKidOffers = unownedOffers.filter((o) => o.collectionTag === 'kid');
  const pool = unownedKidOffers.length > 0 ? unownedKidOffers : unownedOffers;
  const roll =
    typeof params.randomSeed === 'number' && Number.isFinite(params.randomSeed)
      ? Math.abs(params.randomSeed) % 1
      : Math.random();
  const picked = pool[Math.floor(roll * pool.length) % pool.length];

  return {
    ok: true,
    coinBalance: params.coinBalance - KID_MYSTERY_GIFT_PRICE_COINS,
    unlockedAvatars: Array.from(new Set([...params.unlockedAvatars, picked.id])),
    unlockedSubjects: [...params.unlockedSubjects],
    subjectPasses: { ...(params.subjectPasses ?? {}) },
    aiProCredits: params.aiProCredits,
    rewardAvatarId: picked.id,
    messageVi: `Chúc mừng! Hộp Quà 3D Bí Ẩn đã mở ra ${picked.name} (${picked.rarityLabel})!`,
  };
}

export function unlockAvatarWithCoins(params: {
  avatarId: AvatarId;
  coinBalance: number;
  unlockedAvatars: readonly AvatarId[];
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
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
    subjectPasses: { ...(params.subjectPasses ?? {}) },
    aiProCredits: params.aiProCredits,
    messageVi: `Đã mở khóa thành công ${offer.name}!`,
  };
}

export function activatePracticePassWithCoins(params: {
  subject: CourseSubject;
  planId: PracticePassPlanId;
  coinBalance: number;
  currentPermanentSubjects?: readonly CourseSubject[];
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
  nowMs?: number;
  pricing?: EconomyPricingConfig | null;
}): WalletMutationResult {
  const tiers = resolvePracticePassTiers(params.pricing);
  const tier = tiers.find((t) => t.planId === params.planId);
  if (!tier) {
    return { ok: false, errorVi: 'Gói Thẻ luyện tập không tồn tại.' };
  }
  if (
    params.currentPermanentSubjects?.includes(params.subject) ||
    params.unlockedSubjects.includes(params.subject)
  ) {
    return {
      ok: false,
      errorVi: `Môn ${params.subject.toUpperCase()} đã có sẵn trên tài khoản của bạn.`,
    };
  }
  if (params.coinBalance < tier.priceCoins) {
    return {
      ok: false,
      errorVi: `Cần ${tier.priceCoins} Xu để kích hoạt ${tier.label} môn ${params.subject.toUpperCase()} (hiện có ${params.coinBalance} Xu).`,
    };
  }
  const nowMs = params.nowMs ?? Date.now();
  const prevMap = { ...(params.subjectPasses ?? {}) };
  const prevExpMs = prevMap[params.subject] ? Date.parse(prevMap[params.subject]!) : 0;
  const anchorMs = Number.isFinite(prevExpMs) && prevExpMs > nowMs ? prevExpMs : nowMs;
  const nextExpIso = new Date(anchorMs + tier.durationHours * 3600_000).toISOString();
  prevMap[params.subject] = nextExpIso;

  return {
    ok: true,
    coinBalance: params.coinBalance - tier.priceCoins,
    unlockedSubjects: [...params.unlockedSubjects],
    subjectPasses: prevMap,
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: params.aiProCredits,
    messageVi: `Đã kích hoạt ${tier.label} cho môn ${params.subject.toUpperCase()} (chỉ luyện tập & xem tài liệu bảo vệ trực tuyến)!`,
  };
}

const COMBO_3_SUBJECT_PASS_PRICES: Record<PracticePassPlanId, number> = {
  pass_24h: 220,
  pass_7d: 650,
  pass_30d: 1490,
  pass_90d: 2390,
  pass_365d: 4490,
};

export function getComboAllPassesCoinPrice(
  planId: PracticePassPlanId,
  unownedSubjectsCount: number,
  pricing?: EconomyPricingConfig | null
): number {
  const tiers = resolvePracticePassTiers(pricing);
  const tier = tiers.find((t) => t.planId === planId);
  if (!tier || unownedSubjectsCount <= 0) return 0;
  if (unownedSubjectsCount === 1) return tier.priceCoins;
  if (
    unownedSubjectsCount >= 3 &&
    tier.priceCoins === PRACTICE_PASS_TIERS.find((t) => t.planId === planId)?.priceCoins
  ) {
    return COMBO_3_SUBJECT_PASS_PRICES[planId];
  }
  return Math.round((unownedSubjectsCount * tier.priceCoins * 0.85) / 5) * 5;
}

export function activateAllPassesWithCoins(params: {
  planId: PracticePassPlanId;
  coinBalance: number;
  currentPermanentSubjects?: readonly CourseSubject[];
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
  nowMs?: number;
  pricing?: EconomyPricingConfig | null;
}): WalletMutationResult & { activatedSubjects?: CourseSubject[] } {
  const tiers = resolvePracticePassTiers(params.pricing);
  const tier = tiers.find((t) => t.planId === params.planId);
  if (!tier) {
    return { ok: false, errorVi: 'Gói Combo Thẻ luyện tập không tồn tại.' };
  }

  const permanentSet = new Set<CourseSubject>([
    ...(params.currentPermanentSubjects ?? []),
    ...params.unlockedSubjects,
  ]);
  const targetSubjects: CourseSubject[] = (['scratch', 'blockly', 'python'] as const).filter(
    (subj) => !permanentSet.has(subj)
  );

  if (targetSubjects.length === 0) {
    return {
      ok: false,
      errorVi: 'Tài khoản của bạn đã mở toàn bộ 3 môn học rồi.',
    };
  }

  const totalCost = getComboAllPassesCoinPrice(
    params.planId,
    targetSubjects.length,
    params.pricing
  );
  if (params.coinBalance < totalCost) {
    return {
      ok: false,
      errorVi: `Cần ${totalCost.toLocaleString('vi-VN')} Xu để mở Combo ${targetSubjects.length} môn (${tier.durationBadge}) — bạn đang có ${params.coinBalance.toLocaleString('vi-VN')} Xu.`,
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  const prevMap = { ...(params.subjectPasses ?? {}) };
  for (const subj of targetSubjects) {
    const prevExpMs = prevMap[subj] ? Date.parse(prevMap[subj]!) : 0;
    const anchorMs = Number.isFinite(prevExpMs) && prevExpMs > nowMs ? prevExpMs : nowMs;
    prevMap[subj] = new Date(anchorMs + tier.durationHours * 3600_000).toISOString();
  }

  return {
    ok: true,
    coinBalance: params.coinBalance - totalCost,
    unlockedSubjects: [...params.unlockedSubjects],
    subjectPasses: prevMap,
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: params.aiProCredits,
    activatedSubjects: targetSubjects,
    messageVi: `Đã dùng ${totalCost.toLocaleString('vi-VN')} Xu kích hoạt Combo ${tier.label} cho ${targetSubjects
      .map((s) => s.toUpperCase())
      .join(', ')}!`,
  };
}

export function buyAiProPackWithCoins(params: {
  packId: string;
  coinBalance: number;
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
  pricing?: EconomyPricingConfig | null;
}): WalletMutationResult {
  const offers = resolveAiProPackOffers(params.pricing);
  const pack = offers.find((p) => p.id === params.packId);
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
    subjectPasses: { ...(params.subjectPasses ?? {}) },
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: Math.min(10_000, params.aiProCredits + pack.credits),
    messageVi: `Đã cộng +${pack.credits} lượt AI Tutor Pro vào tài khoản!`,
  };
}

export function applyCoinTopUpPackage(params: {
  packageId: string;
  coinBalance: number;
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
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
    subjectPasses: { ...(params.subjectPasses ?? {}) },
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: params.aiProCredits,
    messageVi: `Đã nạp +${totalAdded.toLocaleString('vi-VN')} Xu HKICO từ ${pkg.title}!`,
  };
}

// --- VietQR Bank Transfer & Auto-Unlock Order Settlement ---

export interface VietQrBankOption {
  code: string;
  bin: string;
  shortName: string;
  name: string;
}

export const VIETQR_BANKS: VietQrBankOption[] = [
  { code: 'MB', bin: '970422', shortName: 'MB Bank', name: 'MB Bank (Ngân hàng Quân đội)' },
  { code: 'VCB', bin: '970436', shortName: 'Vietcombank', name: 'Vietcombank (Ngân hàng Ngoại thương)' },
  { code: 'TCB', bin: '970407', shortName: 'Techcombank', name: 'Techcombank (Kỹ thương Việt Nam)' },
  { code: 'BIDV', bin: '970418', shortName: 'BIDV', name: 'BIDV (Đầu tư & Phát triển Việt Nam)' },
  { code: 'ICB', bin: '970415', shortName: 'VietinBank', name: 'VietinBank (Công thương Việt Nam)' },
  { code: 'ACB', bin: '970416', shortName: 'ACB', name: 'ACB (Ngân hàng Á Châu)' },
  { code: 'VPB', bin: '970432', shortName: 'VPBank', name: 'VPBank (Việt Nam Thịnh Vượng)' },
  { code: 'TPB', bin: '970423', shortName: 'TPBank', name: 'TPBank (Ngân hàng Tiên Phong)' },
  { code: 'STB', bin: '970403', shortName: 'Sacombank', name: 'Sacombank (Sài Gòn Thương Tín)' },
  { code: 'VIB', bin: '970441', shortName: 'VIB', name: 'VIB (Ngân hàng Quốc tế)' },
  { code: 'HDB', bin: '970437', shortName: 'HDBank', name: 'HDBank (Phát triển TP.HCM)' },
  { code: 'MSB', bin: '970426', shortName: 'MSB', name: 'MSB (Hàng Hải Việt Nam)' },
  { code: 'OCB', bin: '970448', shortName: 'OCB', name: 'OCB (Phương Đông)' },
  { code: 'SHB', bin: '970443', shortName: 'SHB', name: 'SHB (Sài Gòn - Hà Nội)' },
  { code: 'CAKE', bin: '546034', shortName: 'CAKE', name: 'CAKE by VPBank' },
  { code: 'TIMO', bin: '963388', shortName: 'Timo', name: 'Timo Digital Bank' },
];

export function stripVietnameseDiacritics(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function normalizeBankAccountName(raw: string): string {
  return stripVietnameseDiacritics(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export function normalizeBankAccountNumber(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 32);
}

export function normalizeTransferPrefix(raw: string): string {
  const cleaned = stripVietnameseDiacritics(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
  return cleaned.length >= 2 ? cleaned : 'HKICO';
}

export function generatePaymentTransferCode(
  prefix: string = 'HKICO',
  studentCode?: string
): string {
  const cleanPrefix = normalizeTransferPrefix(prefix);
  const codeTail = stripVietnameseDiacritics(studentCode ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(-4);
  const tsPart = Date.now().toString(36).toUpperCase().slice(-5);
  const randPart = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4).padEnd(4, 'X');
  return `${cleanPrefix}${codeTail}${tsPart}${randPart}`.slice(0, 24);
}

export function buildVietQrImageUrl(params: {
  bankCode: string;
  accountNumber: string;
  accountName: string;
  amountVnd: number;
  addInfo: string;
}): string {
  const cleanBank = params.bankCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanAcct = normalizeBankAccountNumber(params.accountNumber);
  if (!cleanBank || !cleanAcct) return '';
  const cleanName = normalizeBankAccountName(params.accountName);
  const amount = Math.max(1000, Math.round(params.amountVnd));
  const cleanInfo = stripVietnameseDiacritics(params.addInfo)
    .toUpperCase()
    .replace(/[^A-Z0-9\s\-_]/g, '')
    .trim()
    .slice(0, 50);

  const search = new URLSearchParams({
    amount: String(amount),
    addInfo: cleanInfo,
  });
  if (cleanName) {
    search.set('accountName', cleanName);
  }
  return `https://img.vietqr.io/image/${encodeURIComponent(cleanBank)}-${encodeURIComponent(cleanAcct)}-compact2.png?${search.toString()}`;
}

export function buildSePayQrImageUrl(params: {
  bankCode: string;
  accountNumber: string;
  amountVnd: number;
  addInfo: string;
  template?: 'compact' | 'qronly' | 'standee' | '';
}): string {
  const cleanBank = params.bankCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanAcct = normalizeBankAccountNumber(params.accountNumber);
  if (!cleanBank || !cleanAcct) return '';
  const amount = Math.max(1000, Math.round(params.amountVnd));
  const cleanInfo = stripVietnameseDiacritics(params.addInfo)
    .toUpperCase()
    .replace(/[^A-Z0-9\s\-_]/g, '')
    .trim()
    .slice(0, 50);

  const search = new URLSearchParams({
    acc: cleanAcct,
    bank: cleanBank,
    amount: String(amount),
    des: cleanInfo,
  });
  const template = params.template ?? 'compact';
  if (template) {
    search.set('template', template);
  }
  return `https://qr.sepay.vn/img?${search.toString()}`;
}

export interface OrderBundleBreakdown {
  valid: boolean;
  errorVi?: string;
  grossCoins: number;
  passCostCoins: number;
  netWalletCoins: number;
  subjectsToUnlock: CourseSubject[];
  passPlan: PaymentPassPlanChoice;
  summaryVi: string;
}

export function calculateOrderBundleBreakdown(params: {
  packageId: string;
  autoUnlockMode: PaymentAutoUnlockMode;
  targetSubject?: CourseSubject | '';
  targetPassPlan?: PaymentPassPlanChoice;
  permanentSubjects?: readonly CourseSubject[];
  pricing?: EconomyPricingConfig | null;
  orderGrossCoins?: number;
}): OrderBundleBreakdown {
  const packages = resolveCoinTopUpPackages(params.pricing);
  const tiers = resolvePracticePassTiers(params.pricing);
  const pkg = packages.find((p) => p.id === params.packageId);
  if (!pkg) {
    return {
      valid: false,
      errorVi: 'Gói nạp Xu không hợp lệ.',
      grossCoins: 0,
      passCostCoins: 0,
      netWalletCoins: 0,
      subjectsToUnlock: [],
      passPlan: '',
      summaryVi: '',
    };
  }

  const grossCoins =
    typeof params.orderGrossCoins === 'number' && params.orderGrossCoins > 0
      ? Math.round(params.orderGrossCoins)
      : pkg.coins + pkg.bonusCoins;
  if (params.autoUnlockMode === 'coins_only') {
    return {
      valid: true,
      grossCoins,
      passCostCoins: 0,
      netWalletCoins: grossCoins,
      subjectsToUnlock: [],
      passPlan: '',
      summaryVi: `Cộng +${grossCoins.toLocaleString('vi-VN')} Xu vào ví HKICO`,
    };
  }

  const planId: 'pass_7d' | 'pass_30d' | 'pass_90d' | 'pass_365d' =
    params.targetPassPlan === 'pass_365d'
      ? 'pass_365d'
      : params.targetPassPlan === 'pass_90d'
      ? 'pass_90d'
      : params.targetPassPlan === 'pass_30d'
      ? 'pass_30d'
      : 'pass_7d';
  const tier = tiers.find((t) => t.planId === planId)!;
  const permanentSet = new Set(params.permanentSubjects ?? []);

  let requestedSubjects: CourseSubject[] = [];
  if (params.autoUnlockMode === 'single_subject') {
    const subj = params.targetSubject;
    if (subj !== 'scratch' && subj !== 'blockly' && subj !== 'python') {
      return {
        valid: false,
        errorVi: 'Vui lòng chọn môn học muốn tự động mở gói.',
        grossCoins,
        passCostCoins: 0,
        netWalletCoins: grossCoins,
        subjectsToUnlock: [],
        passPlan: planId,
        summaryVi: '',
      };
    }
    requestedSubjects = [subj];
  } else {
    requestedSubjects = ['scratch', 'blockly', 'python'];
  }

  const subjectsToUnlock = requestedSubjects.filter((s) => !permanentSet.has(s));
  const passCostCoins =
    params.autoUnlockMode === 'all_subjects' && subjectsToUnlock.length >= 2
      ? getComboAllPassesCoinPrice(planId, subjectsToUnlock.length, params.pricing)
      : subjectsToUnlock.length * tier.priceCoins;
  if (passCostCoins > grossCoins) {
    return {
      valid: false,
      errorVi: `${pkg.title} (${grossCoins.toLocaleString('vi-VN')} Xu) chưa đủ cho gói tự mở ${tier.durationBadge} (${passCostCoins.toLocaleString('vi-VN')} Xu). Hãy chọn gói Xu lớn hơn hoặc đổi thời hạn ngắn hơn.`,
      grossCoins,
      passCostCoins,
      netWalletCoins: 0,
      subjectsToUnlock: [],
      passPlan: planId,
      summaryVi: '',
    };
  }

  const netWalletCoins = grossCoins - passCostCoins;
  if (subjectsToUnlock.length === 0) {
    return {
      valid: true,
      grossCoins,
      passCostCoins: 0,
      netWalletCoins: grossCoins,
      subjectsToUnlock: [],
      passPlan: planId,
      summaryVi: `Cộng trọn +${grossCoins.toLocaleString('vi-VN')} Xu (các môn đã được mở theo lớp)`,
    };
  }

  const subjNames = subjectsToUnlock.map((s) => s.toUpperCase()).join(', ');
  return {
    valid: true,
    grossCoins,
    passCostCoins,
    netWalletCoins,
    subjectsToUnlock,
    passPlan: planId,
    summaryVi: `Mở tự động Thẻ ${tier.durationBadge} (${subjNames}) + còn +${netWalletCoins.toLocaleString('vi-VN')} Xu vào ví`,
  };
}

export function settlePaidOrderWallet(params: {
  coinBalance: number;
  currentPermanentSubjects?: readonly CourseSubject[];
  unlockedSubjects: readonly CourseSubject[];
  subjectPasses?: SubjectPassMap;
  unlockedAvatars: readonly AvatarId[];
  aiProCredits: number;
  order: {
    packageId: string;
    coins?: number;
    bonusCoins?: number;
    autoUnlockMode: PaymentAutoUnlockMode;
    targetSubject?: CourseSubject | '';
    targetPassPlan?: PaymentPassPlanChoice;
  };
  nowMs?: number;
  pricing?: EconomyPricingConfig | null;
}): WalletMutationResult & { unlockedPassSubjects?: CourseSubject[]; passPlanApplied?: PaymentPassPlanChoice } {
  const packages = resolveCoinTopUpPackages(params.pricing);
  const pkg = packages.find((p) => p.id === params.order.packageId);
  if (!pkg) {
    return { ok: false, errorVi: 'Gói nạp Xu không hợp lệ.' };
  }

  const orderGrossCoins =
    typeof params.order.coins === 'number' && params.order.coins > 0
      ? Math.round(params.order.coins) + Math.max(0, Math.round(params.order.bonusCoins ?? 0))
      : pkg.coins + pkg.bonusCoins;

  const breakdown = calculateOrderBundleBreakdown({
    packageId: params.order.packageId,
    autoUnlockMode: params.order.autoUnlockMode,
    targetSubject: params.order.targetSubject,
    targetPassPlan: params.order.targetPassPlan,
    permanentSubjects: params.currentPermanentSubjects,
    pricing: params.pricing,
    orderGrossCoins,
  });

  const totalGross = orderGrossCoins;
  let workingCoins = Math.min(MAX_COIN_BALANCE, Math.max(0, Math.round(params.coinBalance)) + totalGross);
  let workingPasses: SubjectPassMap = sanitizeSubjectPasses(params.subjectPasses);
  const unlockedPassSubjects: CourseSubject[] = [];

  if (breakdown.valid && breakdown.subjectsToUnlock.length > 0 && breakdown.passPlan) {
    const nowMs = params.nowMs ?? Date.now();
    if (
      params.order.autoUnlockMode === 'all_subjects' &&
      breakdown.subjectsToUnlock.length >= 2
    ) {
      const comboRes = activateAllPassesWithCoins({
        planId: breakdown.passPlan,
        coinBalance: workingCoins,
        currentPermanentSubjects: params.currentPermanentSubjects,
        unlockedSubjects: params.unlockedSubjects,
        subjectPasses: workingPasses,
        unlockedAvatars: params.unlockedAvatars,
        aiProCredits: params.aiProCredits,
        nowMs,
        pricing: params.pricing,
      });
      if (comboRes.ok) {
        workingCoins = comboRes.coinBalance;
        workingPasses = comboRes.subjectPasses;
        unlockedPassSubjects.push(...(comboRes.activatedSubjects ?? breakdown.subjectsToUnlock));
      }
    } else {
      for (const subj of breakdown.subjectsToUnlock) {
        const passRes = activatePracticePassWithCoins({
          subject: subj,
          planId: breakdown.passPlan,
          coinBalance: workingCoins,
          currentPermanentSubjects: params.currentPermanentSubjects,
          unlockedSubjects: params.unlockedSubjects,
          subjectPasses: workingPasses,
          unlockedAvatars: params.unlockedAvatars,
          aiProCredits: params.aiProCredits,
          nowMs,
          pricing: params.pricing,
        });
        if (passRes.ok) {
          workingCoins = passRes.coinBalance;
          workingPasses = passRes.subjectPasses;
          unlockedPassSubjects.push(subj);
        }
      }
    }
  }

  const tierLabel =
    breakdown.passPlan === 'pass_365d'
      ? '365 ngày (Trọn năm)'
      : breakdown.passPlan === 'pass_90d'
      ? '90 ngày (Học kỳ)'
      : breakdown.passPlan === 'pass_30d'
      ? '30 ngày'
      : breakdown.passPlan === 'pass_7d'
      ? '7 ngày'
      : '';
  const messageVi =
    unlockedPassSubjects.length > 0
      ? `Thanh toán thành công ${pkg.title}! Đã tự động mở Thẻ ${tierLabel} môn ${unlockedPassSubjects
          .map((s) => s.toUpperCase())
          .join(', ')} và cập nhật số dư ví còn ${workingCoins.toLocaleString('vi-VN')} Xu.`
      : `Thanh toán thành công ${pkg.title}! Đã cộng +${totalGross.toLocaleString('vi-VN')} Xu vào ví (Số dư: ${workingCoins.toLocaleString('vi-VN')} Xu).`;

  return {
    ok: true,
    coinBalance: workingCoins,
    unlockedSubjects: [...params.unlockedSubjects],
    subjectPasses: workingPasses,
    unlockedAvatars: [...params.unlockedAvatars],
    aiProCredits: params.aiProCredits,
    unlockedPassSubjects,
    passPlanApplied: breakdown.passPlan,
    messageVi,
  };
}

// --- Micro-Missions (Low-Amount Motivational Quests) ---

export type CoinMissionId = 'daily_checkin' | 'daily_exam' | 'weekly_high_score';

export interface CoinMissionDefinition {
  id: CoinMissionId;
  title: string;
  description: string;
  rewardCoins: number;
  cadenceLabel: string;
}

export const COIN_MISSIONS: CoinMissionDefinition[] = [
  {
    id: 'daily_checkin',
    title: 'Điểm danh học tập hôm nay',
    description: 'Vào HKICO Arena điểm danh mỗi ngày để nhận quà động lực nhỏ.',
    rewardCoins: 5,
    cadenceLabel: '1 lần / ngày',
  },
  {
    id: 'daily_exam',
    title: 'Hoàn thành 1 đề luyện tập hôm nay',
    description: 'Nộp tối thiểu 1 bài luyện hoặc thi thử trong ngày (GMT+7).',
    rewardCoins: 10,
    cadenceLabel: '1 lần / ngày',
  },
  {
    id: 'weekly_high_score',
    title: 'Đạt ≥ 80% chính xác trong tuần',
    description: 'Giữ phong độ cao với ít nhất 1 bài đạt từ 80% trở lên trong tuần.',
    rewardCoins: 15,
    cadenceLabel: '1 lần / tuần',
  },
];

export function getMissionPeriodKey(missionId: CoinMissionId, now: Date = new Date()): string {
  if (missionId === 'weekly_high_score') {
    return `${missionId}:${getGmt7WeekKey(now)}`;
  }
  return `${missionId}:${getGmt7DateKey(now)}`;
}

export function generatePersonalReferralCode(seed: string): string {
  const cleaned = stripVietnameseDiacritics(seed)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const tail = (cleaned || 'HKICO1').slice(0, 8);
  return `REF-${tail}`;
}

export interface MonthlyRevenueBucket {
  yearMonth: string; // YYYY-MM
  label: string; // MM/YYYY
  revenueVnd: number;
  orderCount: number;
  coinsGranted: number;
}

export interface RevenueReportSummary {
  todayVnd: number;
  todayCount: number;
  selectedMonthKey: string;
  selectedMonthVnd: number;
  selectedMonthCount: number;
  selectedYear: number;
  yearVnd: number;
  yearCount: number;
  autoMatchedCount: number;
  monthlyBuckets: MonthlyRevenueBucket[];
  availableMonths: string[];
  recentSettledOrders: PaymentOrder[];
}

export function computeRevenueReport(
  orders: readonly PaymentOrder[],
  selectedMonthKey?: string,
  now: Date = new Date()
): RevenueReportSummary {
  const todayKey = getGmt7DateKey(now);
  const currentMonthKey = todayKey.slice(0, 7); // YYYY-MM
  const activeMonthKey =
    selectedMonthKey && /^\d{4}-\d{2}$/.test(selectedMonthKey)
      ? selectedMonthKey
      : currentMonthKey;
  const activeYear = Number(activeMonthKey.slice(0, 4)) || Number(todayKey.slice(0, 4));

  const paidOrders = orders.filter(
    (o) => o.status === 'paid' || Boolean(o.webhookTxRef.trim())
  );

  let todayVnd = 0;
  let todayCount = 0;
  let selectedMonthVnd = 0;
  let selectedMonthCount = 0;
  let yearVnd = 0;
  let yearCount = 0;
  let autoMatchedCount = 0;

  const bucketMap = new Map<string, MonthlyRevenueBucket>();
  const monthsSet = new Set<string>([currentMonthKey]);

  for (const ord of paidOrders) {
    const rawTime = ord.paidAt || ord.updatedAt || ord.createdAt;
    const parsedMs = rawTime ? Date.parse(rawTime) : now.getTime();
    const ordDate = Number.isFinite(parsedMs) ? new Date(parsedMs) : now;
    const ordDayKey = getGmt7DateKey(ordDate);
    const ordMonthKey = ordDayKey.slice(0, 7);
    const ordYear = Number(ordMonthKey.slice(0, 4));
    const coinsGranted = Math.max(0, Math.round(ord.coins + ord.bonusCoins));

    monthsSet.add(ordMonthKey);

    if (ord.webhookTxRef.trim()) {
      autoMatchedCount += 1;
    }
    if (ordDayKey === todayKey) {
      todayVnd += ord.amountVnd;
      todayCount += 1;
    }
    if (ordMonthKey === activeMonthKey) {
      selectedMonthVnd += ord.amountVnd;
      selectedMonthCount += 1;
    }
    if (ordYear === activeYear) {
      yearVnd += ord.amountVnd;
      yearCount += 1;
      const existing = bucketMap.get(ordMonthKey);
      if (existing) {
        existing.revenueVnd += ord.amountVnd;
        existing.orderCount += 1;
        existing.coinsGranted += coinsGranted;
      } else {
        const mm = ordMonthKey.slice(5, 7);
        bucketMap.set(ordMonthKey, {
          yearMonth: ordMonthKey,
          label: `Tháng ${mm}/${activeYear}`,
          revenueVnd: ord.amountVnd,
          orderCount: 1,
          coinsGranted,
        });
      }
    }
  }

  const monthlyBuckets = Array.from(bucketMap.values()).sort((a, b) =>
    b.yearMonth.localeCompare(a.yearMonth)
  );
  const availableMonths = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
  const recentSettledOrders = [...paidOrders]
    .sort((a, b) =>
      (b.paidAt || b.updatedAt || b.createdAt).localeCompare(
        a.paidAt || a.updatedAt || a.createdAt
      )
    )
    .slice(0, 20);

  return {
    todayVnd,
    todayCount,
    selectedMonthKey: activeMonthKey,
    selectedMonthVnd,
    selectedMonthCount,
    selectedYear: activeYear,
    yearVnd,
    yearCount,
    autoMatchedCount,
    monthlyBuckets,
    availableMonths,
    recentSettledOrders,
  };
}

export interface UserWalletPatchInput {
  coinBalance?: number;
  unlockedSubjects?: CourseSubject[];
  subjectPasses?: SubjectPassMap;
  docPasses?: SubjectPassMap;
  lastDailyCoinResetKey?: string;
  lastWeeklyCoinResetKey?: string;
  unlockedAvatars?: AvatarId[];
  aiProCredits?: number;
  avatarId?: AvatarId;
}

export interface SanitizedUserWalletPayload {
  coinBalance?: number;
  unlockedSubjects?: CourseSubject[];
  subjectPasses?: SubjectPassMap;
  docPasses?: SubjectPassMap;
  lastDailyCoinResetKey?: string;
  lastWeeklyCoinResetKey?: string;
  unlockedAvatars?: AvatarId[];
  aiProCredits?: number;
  avatarId?: AvatarId;
}

const ALLOWED_WALLET_SUBJECTS = new Set<CourseSubject>(['scratch', 'blockly', 'python']);

/**
 * Sanitizes a partial user wallet update so every outgoing field strictly satisfies
 * `firestore.rules` (`isValidUserProfile` + `affectedKeys().hasOnly(...)`) and never
 * writes NaN, Infinity, oversized arrays, or invalid subject/avatar identifiers.
 */
export function buildUserWalletUpdatePayload(
  patch: UserWalletPatchInput,
  normalizeAvatar: (raw: unknown) => AvatarId
): { payload: SanitizedUserWalletPayload; hasFields: boolean } {
  const payload: SanitizedUserWalletPayload = {};

  if (typeof patch.coinBalance === 'number' && Number.isFinite(patch.coinBalance)) {
    payload.coinBalance = Math.max(
      0,
      Math.min(MAX_COIN_BALANCE, Math.round(patch.coinBalance))
    );
  }

  if (Array.isArray(patch.unlockedSubjects)) {
    const cleanSubjects: CourseSubject[] = [];
    for (const rawSubj of patch.unlockedSubjects) {
      const s = String(rawSubj ?? '').trim().toLowerCase() as CourseSubject;
      if (ALLOWED_WALLET_SUBJECTS.has(s) && !cleanSubjects.includes(s)) {
        cleanSubjects.push(s);
      }
      if (cleanSubjects.length >= 3) break;
    }
    payload.unlockedSubjects = cleanSubjects;
  }

  if (patch.subjectPasses !== undefined) {
    payload.subjectPasses = sanitizeSubjectPasses(patch.subjectPasses);
  }

  if (patch.docPasses !== undefined) {
    payload.docPasses = sanitizeSubjectPasses(patch.docPasses);
  }

  if (typeof patch.lastDailyCoinResetKey === 'string') {
    payload.lastDailyCoinResetKey = patch.lastDailyCoinResetKey.trim().slice(0, 16);
  }

  if (typeof patch.lastWeeklyCoinResetKey === 'string') {
    payload.lastWeeklyCoinResetKey = patch.lastWeeklyCoinResetKey.trim().slice(0, 16);
  }

  if (Array.isArray(patch.unlockedAvatars)) {
    const cleanAvatars = Array.from(
      new Set(patch.unlockedAvatars.map((a) => normalizeAvatar(a)))
    ).slice(0, 40);
    payload.unlockedAvatars = cleanAvatars;
  }

  if (typeof patch.aiProCredits === 'number' && Number.isFinite(patch.aiProCredits)) {
    payload.aiProCredits = Math.max(
      0,
      Math.min(10_000, Math.round(patch.aiProCredits))
    );
  }

  if (patch.avatarId !== undefined) {
    payload.avatarId = normalizeAvatar(patch.avatarId);
  }

  return {
    payload,
    hasFields: Object.keys(payload).length > 0,
  };
}


