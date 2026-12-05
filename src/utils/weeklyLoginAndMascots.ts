import { getGmt7DateKey, getGmt7WeekKey, MAX_COIN_BALANCE } from './monetization';

export type MascotId =
  | 'owl'
  | 'bot'
  | 'cyber_cat'
  | 'astro_shiba'
  | 'mecha_dino'
  | 'crystal_unicorn'
  | 'santa_reindeer'
  | 'golden_dragon';

export type MascotRarity = 'default' | 'rare' | 'epic' | 'festival' | 'mythic';

export interface MascotCatalogItem {
  id: MascotId;
  name: string;
  shortName: string;
  rarity: MascotRarity;
  rarityLabel: string;
  priceCoins: number;
  isDefaultFree: boolean;
  isDay7WeeklyReward?: boolean;
  tagline: string;
  accentGradient: string;
  badgeClass: string;
  pokeGreetings: string[];
}

export const DEFAULT_FREE_MASCOT_IDS: MascotId[] = ['owl', 'bot'];

export const MASCOT_CATALOG: MascotCatalogItem[] = [
  {
    id: 'owl',
    name: 'Cú Tri Thức 3D',
    shortName: 'Cú Tri Thức',
    rarity: 'default',
    rarityLabel: 'Mặc định · Miễn phí',
    priceCoins: 0,
    isDefaultFree: true,
    tagline: 'Linh vật Cú phi công SteamLab TL đồng hành ôn luyện 3 môn HKICO.',
    accentGradient: 'from-[#0B2242] to-[#0099D6]',
    badgeClass: 'bg-sky-100 text-sky-900',
    pokeGreetings: [
      'Hú hú! Bạn vừa chạm vào Cú Tri Thức 3D đó! Hãy kéo xoay mình 360° hoặc điểm danh 7 ngày nhận Xu nhé!',
      'Cú Tri Thức chúc bạn đạt Huy chương Vàng HKICO! Hôm nay bạn đã điểm danh nhận Xu chưa nào?',
    ],
  },
  {
    id: 'bot',
    name: 'Robot AI 3D',
    shortName: 'Robot AI',
    rarity: 'default',
    rarityLabel: 'Mặc định · Miễn phí',
    priceCoins: 0,
    isDefaultFree: true,
    tagline: 'Chú Robot thông minh với mắt LED xanh và ăng-ten phân tích thuật toán.',
    accentGradient: 'from-slate-800 to-cyan-600',
    badgeClass: 'bg-slate-200 text-slate-800',
    pokeGreetings: [
      'Beep boop! Robot AI 3D sẵn sàng hỗ trợ! Kéo để xoay mình 360° hoặc mở Gia sư AI bên dưới nhé!',
      'Hệ thống tư duy 100% năng lượng! Cùng chinh phục bài tập Scratch, Blockly & Python nào!',
    ],
  },
  {
    id: 'cyber_cat',
    name: 'Mèo Công Nghệ Neon 3D',
    shortName: 'Mèo Neon',
    rarity: 'rare',
    rarityLabel: 'Hiếm · Cyber Pet',
    priceCoins: 150,
    isDefaultFree: false,
    tagline: 'Chú mèo công nghệ tai phát sáng xanh ngọc, đeo chuông vàng cực đáng yêu!',
    accentGradient: 'from-cyan-500 to-blue-600',
    badgeClass: 'bg-cyan-100 text-cyan-900',
    pokeGreetings: [
      'Meow~ Mèo Công Nghệ Neon đây! Càng luyện nhiều câu đúng, mình càng nhảy cao đó!',
      'Meow~ Nhớ vào bảng Điểm danh 7 ngày để rinh thật nhiều Xu và quà xịn nhé!',
    ],
  },
  {
    id: 'astro_shiba',
    name: 'Cún Shiba Phi Hành Gia 3D',
    shortName: 'Shiba Vũ Trụ',
    rarity: 'rare',
    rarityLabel: 'Hiếm · Space Hero',
    priceCoins: 200,
    isDefaultFree: false,
    tagline: 'Cún Shiba dũng cảm đội mũ phi hành gia kính trong suốt khám phá ngân hà code!',
    accentGradient: 'from-amber-500 to-orange-600',
    badgeClass: 'bg-amber-100 text-amber-900',
    pokeGreetings: [
      'Gâu gâu! Phi hành gia Shiba sẵn sàng phóng tên lửa chinh phục đề Chung kết HKICO!',
      'Từ trạm không gian SteamLab TL: Chúc bạn hôm nay làm bài thật chuẩn xác nhé!',
    ],
  },
  {
    id: 'mecha_dino',
    name: 'Khủng Long Blockly 3D',
    shortName: 'Dino Blockly',
    rarity: 'epic',
    rarityLabel: 'Sử thi · Dino Tech',
    priceCoins: 280,
    isDefaultFree: false,
    tagline: 'Khủng long xanh ngọc đeo kính lập trình, gai lưng phát sáng năng lượng thuật toán.',
    accentGradient: 'from-emerald-500 to-teal-700',
    badgeClass: 'bg-emerald-100 text-emerald-900',
    pokeGreetings: [
      'Grào~ Khủng Long Blockly cực mê vòng lặp và hàm! Cậu cần mình gợi ý bài nào không?',
      'Roar! Cố lên nào chiến binh nhí, giải xong đề này là lên Bảng Vàng Vinh Danh ngay!',
    ],
  },
  {
    id: 'crystal_unicorn',
    name: 'Kỳ Lân Pha Lê Cầu Vồng 3D',
    shortName: 'Kỳ Lân Pha Lê',
    rarity: 'epic',
    rarityLabel: 'Sử thi · Crystal Star',
    priceCoins: 340,
    isDefaultFree: false,
    tagline: 'Kỳ lân ngọc trai sừng xoắn vàng óng cùng bờm cầu vồng lấp lánh phép màu sáng tạo.',
    accentGradient: 'from-pink-500 via-fuchsia-500 to-violet-600',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-900',
    pokeGreetings: [
      'Lấp lánh quá! Kỳ Lân Pha Lê gửi phép màu tập trung cho cậu làm bài đạt 100% nhé!',
      'Cầu vồng sáng tạo đã sẵn sàng! Kéo xoay mình 360° để ngắm chiếc sừng pha lê nào!',
    ],
  },
  {
    id: 'santa_reindeer',
    name: 'Tuần Lộc Noel Phép Thuật 3D',
    shortName: 'Tuần Lộc Noel',
    rarity: 'festival',
    rarityLabel: 'Lễ hội · Noel Edition',
    priceCoins: 380,
    isDefaultFree: false,
    tagline: 'Chú tuần lộc mũi đỏ phát sáng đội mũ Ông già Noel cùng gạc vàng tỏa tuyết lung linh!',
    accentGradient: 'from-rose-600 via-red-600 to-emerald-600',
    badgeClass: 'bg-rose-100 text-rose-900',
    pokeGreetings: [
      'Ho Ho Ho! Tuần Lộc Noel mũi đỏ chúc bạn một mùa lễ hội rực rỡ và tràn đầy Xu thưởng!',
      'Chuông leng keng! Học giỏi mỗi ngày để Ông già Noel tặng thêm nhiều Huy chương Vàng nhé!',
    ],
  },
  {
    id: 'golden_dragon',
    name: 'Rồng Vàng Hoàng Kim 3D',
    shortName: 'Rồng Hoàng Kim',
    rarity: 'mythic',
    rarityLabel: 'Thần thoại · Quà Ngày 7',
    priceCoins: 500,
    isDefaultFree: false,
    isDay7WeeklyReward: true,
    tagline: 'Linh thú Rồng Vàng đội vương miện HKICO & ngọc lửa — Tặng MIỄN PHÍ khi điểm danh đủ 7 ngày!',
    accentGradient: 'from-amber-500 via-yellow-500 to-red-600',
    badgeClass: 'bg-amber-200 text-amber-950',
    pokeGreetings: [
      'Rồng Vàng Hoàng Kim chào nhà vô địch! Bạn thật kiên trì khi chinh phục chuỗi 7 ngày!',
      'Hào quang Hoàng Kim tỏa sáng! Cùng nhau ghi tên lên Bảng Vàng Vinh Danh HKICO nào!',
    ],
  },
];

export const MASCOT_CATALOG_MAP = new Map<MascotId, MascotCatalogItem>(
  MASCOT_CATALOG.map((item) => [item.id, item])
);

export const DAY_7_GRAND_PRIZE_MASCOT_ID: MascotId = 'golden_dragon';
export const DAY_7_ALL_MASCOTS_OWNED_FALLBACK_COINS = 200;

export function normalizeMascotId(raw: unknown): MascotId {
  const val = String(raw ?? '').trim().toLowerCase() as MascotId;
  return MASCOT_CATALOG_MAP.has(val) ? val : 'owl';
}

export function isMascotOwned(
  mascotId: MascotId,
  ownedMascots: readonly MascotId[] | undefined,
  isSuperadmin = false
): boolean {
  if (isSuperadmin) return true;
  const item = MASCOT_CATALOG_MAP.get(mascotId);
  if (item?.isDefaultFree) return true;
  return Array.isArray(ownedMascots) && ownedMascots.includes(mascotId);
}

export function sanitizeOwnedMascots(raw: unknown): MascotId[] {
  const out = new Set<MascotId>(DEFAULT_FREE_MASCOT_IDS);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const id = String(item ?? '').trim().toLowerCase() as MascotId;
      if (MASCOT_CATALOG_MAP.has(id)) {
        out.add(id);
      }
    }
  }
  return Array.from(out);
}

// --- 7-Day Weekly Login Reward System (Replaces Old Auto Coin Reset) ---

export interface WeeklyLoginDayReward {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  subtitle: string;
  coins: number;
  aiProCredits: number;
  mascotRewardId?: MascotId;
  highlight?: boolean;
}

export const WEEKLY_LOGIN_REWARDS: WeeklyLoginDayReward[] = [
  {
    day: 1,
    title: 'Ngày 1',
    subtitle: 'Khởi động tuần mới',
    coins: 20,
    aiProCredits: 0,
  },
  {
    day: 2,
    title: 'Ngày 2',
    subtitle: 'Chăm chỉ mỗi ngày',
    coins: 30,
    aiProCredits: 0,
  },
  {
    day: 3,
    title: 'Ngày 3',
    subtitle: 'Tăng tốc tư duy',
    coins: 40,
    aiProCredits: 1,
  },
  {
    day: 4,
    title: 'Ngày 4',
    subtitle: 'Vượt mốc giữa tuần',
    coins: 50,
    aiProCredits: 0,
  },
  {
    day: 5,
    title: 'Ngày 5',
    subtitle: 'Bền bỉ bứt phá',
    coins: 65,
    aiProCredits: 2,
  },
  {
    day: 6,
    title: 'Ngày 6',
    subtitle: 'Chạm đỉnh Siêu Sao',
    coins: 85,
    aiProCredits: 0,
  },
  {
    day: 7,
    title: 'Ngày 7',
    subtitle: 'Quà Mascot 3D Xịn Sò!',
    coins: 120,
    aiProCredits: 2,
    mascotRewardId: DAY_7_GRAND_PRIZE_MASCOT_ID,
    highlight: true,
  },
];

export interface WeeklyCheckInState {
  weekKey: string; // ISO week in GMT+7 (e.g., "2026-W49")
  claimedDays: number[]; // e.g., [1, 2, 3]
  lastClaimDateKey: string | null; // YYYY-MM-DD in GMT+7
  totalCheckIns: number;
  updatedAt: string;
}

export function createEmptyWeeklyCheckInState(now: Date = new Date()): WeeklyCheckInState {
  return {
    weekKey: getGmt7WeekKey(now),
    claimedDays: [],
    lastClaimDateKey: null,
    totalCheckIns: 0,
    updatedAt: now.toISOString(),
  };
}

export function sanitizeWeeklyCheckInState(
  raw: unknown,
  now: Date = new Date()
): WeeklyCheckInState {
  const currentWeek = getGmt7WeekKey(now);
  if (!raw || typeof raw !== 'object') {
    return createEmptyWeeklyCheckInState(now);
  }
  const obj = raw as Partial<WeeklyCheckInState>;
  const storedWeek = typeof obj.weekKey === 'string' ? obj.weekKey.trim() : '';
  const totalCheckIns =
    typeof obj.totalCheckIns === 'number' && Number.isFinite(obj.totalCheckIns)
      ? Math.max(0, Math.round(obj.totalCheckIns))
      : 0;

  // Reset weekly track cleanly on a new GMT+7 Monday week
  if (storedWeek !== currentWeek) {
    return {
      weekKey: currentWeek,
      claimedDays: [],
      lastClaimDateKey:
        typeof obj.lastClaimDateKey === 'string' && obj.lastClaimDateKey.trim()
          ? obj.lastClaimDateKey.trim().slice(0, 16)
          : null,
      totalCheckIns,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now.toISOString(),
    };
  }

  const claimedDays = Array.isArray(obj.claimedDays)
    ? Array.from(
        new Set(
          obj.claimedDays
            .map((d) => Math.round(Number(d)))
            .filter((d) => Number.isFinite(d) && d >= 1 && d <= 7)
        )
      ).sort((a, b) => a - b)
    : [];

  return {
    weekKey: currentWeek,
    claimedDays,
    lastClaimDateKey:
      typeof obj.lastClaimDateKey === 'string' && obj.lastClaimDateKey.trim()
        ? obj.lastClaimDateKey.trim().slice(0, 16)
        : null,
    totalCheckIns,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now.toISOString(),
  };
}

export interface WeeklyCheckInStatusView {
  weekKey: string;
  todayKey: string;
  claimedDays: number[];
  claimedCount: number;
  claimedToday: boolean;
  isWeekCompleted: boolean;
  nextClaimDay: number | null; // 1..7 if claimable today, else next upcoming day
  canClaimToday: boolean;
  todayReward: WeeklyLoginDayReward | null;
}

export function getWeeklyCheckInStatus(
  state: WeeklyCheckInState | null | undefined,
  now: Date = new Date()
): WeeklyCheckInStatusView {
  const clean = sanitizeWeeklyCheckInState(state, now);
  const todayKey = getGmt7DateKey(now);
  const claimedCount = clean.claimedDays.length;
  const isWeekCompleted = claimedCount >= 7;
  const claimedToday = clean.lastClaimDateKey === todayKey && claimedCount > 0;
  const nextDayNum = isWeekCompleted ? null : Math.min(7, claimedCount + 1);
  const canClaimToday = !isWeekCompleted && !claimedToday && nextDayNum !== null;
  const todayReward =
    nextDayNum !== null
      ? WEEKLY_LOGIN_REWARDS.find((r) => r.day === nextDayNum) ?? null
      : null;

  return {
    weekKey: clean.weekKey,
    todayKey,
    claimedDays: clean.claimedDays,
    claimedCount,
    claimedToday,
    isWeekCompleted,
    nextClaimDay: nextDayNum,
    canClaimToday,
    todayReward,
  };
}

export type WeeklyCheckInClaimResult =
  | {
      ok: true;
      dayClaimed: number;
      coinsGranted: number;
      aiCreditsGranted: number;
      unlockedMascotId: MascotId | null;
      nextState: WeeklyCheckInState;
      nextOwnedMascots: MascotId[];
      messageVi: string;
    }
  | {
      ok: false;
      errorVi: string;
    };

export function evaluateWeeklyCheckInClaim(params: {
  currentState: WeeklyCheckInState | null | undefined;
  ownedMascots: readonly MascotId[] | undefined;
  now?: Date;
}): WeeklyCheckInClaimResult {
  const now = params.now ?? new Date();
  const clean = sanitizeWeeklyCheckInState(params.currentState, now);
  const status = getWeeklyCheckInStatus(clean, now);

  if (status.isWeekCompleted) {
    return {
      ok: false,
      errorVi: 'Bạn đã nhận trọn bộ 7 ngày đăng nhập tuần này! Hẹn gặp lại vào Thứ 2 tuần sau nhé.',
    };
  }
  if (status.claimedToday || !status.canClaimToday || !status.todayReward) {
    return {
      ok: false,
      errorVi: 'Hôm nay bạn đã điểm danh nhận thưởng rồi. Hãy quay lại vào ngày mai (00:00 GMT+7) nhé!',
    };
  }

  const reward = status.todayReward;
  const currentOwned = sanitizeOwnedMascots(params.ownedMascots);
  let coinsGranted = reward.coins;
  const aiCreditsGranted = reward.aiProCredits;
  let unlockedMascotId: MascotId | null = null;
  const nextOwned = [...currentOwned];

  if (reward.day === 7) {
    const primaryMascot = reward.mascotRewardId ?? DAY_7_GRAND_PRIZE_MASCOT_ID;
    if (!nextOwned.includes(primaryMascot)) {
      nextOwned.push(primaryMascot);
      unlockedMascotId = primaryMascot;
    } else {
      // If student already owns Golden Dragon, award another unowned premium mascot!
      const unownedAlt = MASCOT_CATALOG.find(
        (m) => !m.isDefaultFree && !nextOwned.includes(m.id)
      );
      if (unownedAlt) {
        nextOwned.push(unownedAlt.id);
        unlockedMascotId = unownedAlt.id;
      } else {
        // Student owns ALL mascots — convert Day 7 mascot bonus into extra coins!
        coinsGranted += DAY_7_ALL_MASCOTS_OWNED_FALLBACK_COINS;
      }
    }
  }

  const nextState: WeeklyCheckInState = {
    weekKey: status.weekKey,
    claimedDays: [...clean.claimedDays, reward.day].sort((a, b) => a - b),
    lastClaimDateKey: status.todayKey,
    totalCheckIns: clean.totalCheckIns + 1,
    updatedAt: now.toISOString(),
  };

  const parts: string[] = [`+${coinsGranted.toLocaleString('vi-VN')} Xu`];
  if (aiCreditsGranted > 0) {
    parts.push(`+${aiCreditsGranted} lượt AI Pro`);
  }
  if (unlockedMascotId) {
    const mascotMeta = MASCOT_CATALOG_MAP.get(unlockedMascotId);
    parts.push(`Linh vật 3D "${mascotMeta?.name ?? unlockedMascotId}"`);
  }

  const messageVi =
    reward.day === 7 && unlockedMascotId
      ? `Chúc mừng hoàn thành Ngày 7! Bạn nhận ${parts.join(' & ')} — có thể trang bị ngay ở góc phải màn hình!`
      : `Điểm danh ${reward.title} thành công! Bạn vừa nhận ${parts.join(' và ')}.`;

  return {
    ok: true,
    dayClaimed: reward.day,
    coinsGranted,
    aiCreditsGranted,
    unlockedMascotId,
    nextState,
    nextOwnedMascots: nextOwned,
    messageVi,
  };
}

export type MascotPurchaseResult =
  | {
      ok: true;
      nextCoinBalance: number;
      nextOwnedMascots: MascotId[];
      mascot: MascotCatalogItem;
      messageVi: string;
    }
  | {
      ok: false;
      errorVi: string;
    };

export function purchaseMascotWithCoins(params: {
  mascotId: MascotId;
  coinBalance: number;
  ownedMascots: readonly MascotId[] | undefined;
}): MascotPurchaseResult {
  const mascot = MASCOT_CATALOG_MAP.get(params.mascotId);
  if (!mascot) {
    return { ok: false, errorVi: 'Linh vật Mascot 3D không tồn tại.' };
  }
  const owned = sanitizeOwnedMascots(params.ownedMascots);
  if (mascot.isDefaultFree || owned.includes(mascot.id)) {
    return { ok: false, errorVi: `Bạn đã sở hữu ${mascot.name} rồi.` };
  }
  const safeBalance = Math.max(0, Math.min(MAX_COIN_BALANCE, Math.round(params.coinBalance)));
  if (safeBalance < mascot.priceCoins) {
    return {
      ok: false,
      errorVi: `Cần ${mascot.priceCoins.toLocaleString('vi-VN')} Xu để mở khóa ${mascot.name} (bạn đang có ${safeBalance.toLocaleString('vi-VN')} Xu).`,
    };
  }
  return {
    ok: true,
    nextCoinBalance: safeBalance - mascot.priceCoins,
    nextOwnedMascots: Array.from(new Set([...owned, mascot.id])),
    mascot,
    messageVi: `Đã mở khóa thành công ${mascot.name}! Bấm "Trang bị ngay" để thay thế Linh vật mặc định ở góc phải nhé.`,
  };
}
