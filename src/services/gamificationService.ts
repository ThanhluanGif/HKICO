import { auth } from '../firebase';
import {
  createEmptyWeeklyCheckInState,
  DEFAULT_FREE_MASCOT_IDS,
  evaluateWeeklyCheckInClaim,
  MascotId,
  normalizeMascotId,
  sanitizeOwnedMascots,
  sanitizeWeeklyCheckInState,
  WeeklyCheckInState,
} from '../utils/weeklyLoginAndMascots';
import {
  FestivalConfigPayload,
  FestivalThemeSelection,
  normalizeFestivalSelection,
} from '../utils/festivalThemes';
import {
  DEFAULT_SEED_HONOR_ROLL,
  HonorAwardCategory,
  HonorRollRecord,
  sanitizeHonorRollRecord,
} from '../utils/honorRoll';
import { CourseSubject } from '../types/exam';

const LOCAL_WEEKLY_KEY_PREFIX = 'hkico_weekly_checkin_v1_';
const LOCAL_MASCOTS_KEY_PREFIX = 'hkico_owned_mascots_v1_';
const LOCAL_EQUIPPED_MASCOT_KEY_PREFIX = 'hkico_equipped_mascot_v1_';
const LOCAL_HONOR_ROLL_KEY = 'hkico_honor_roll_cache_v1';
const LOCAL_FESTIVAL_PREF_KEY = 'hkico_festival_local_pref_v1';
const LOCAL_FESTIVAL_EFFECTS_KEY = 'hkico_festival_effects_enabled_v1';

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      // Fall back without token
    }
  }
  return headers;
}

function readLocalJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export interface GamificationMePayload {
  weeklyCheckIn: WeeklyCheckInState;
  ownedMascots: MascotId[];
  equippedMascot: MascotId;
  festivalConfig: FestivalConfigPayload;
}

export function loadLocalGamificationState(uid?: string | null): GamificationMePayload {
  const safeId = uid || 'guest';
  const weekly = sanitizeWeeklyCheckInState(readLocalJson(`${LOCAL_WEEKLY_KEY_PREFIX}${safeId}`));
  const owned = sanitizeOwnedMascots(readLocalJson(`${LOCAL_MASCOTS_KEY_PREFIX}${safeId}`));
  const equippedRaw = readLocalJson<string>(`${LOCAL_EQUIPPED_MASCOT_KEY_PREFIX}${safeId}`);
  const equipped = equippedRaw ? normalizeMascotId(equippedRaw) : 'owl';
  return {
    weeklyCheckIn: weekly,
    ownedMascots: owned,
    equippedMascot: owned.includes(equipped) ? equipped : 'owl',
    festivalConfig: { globalTheme: 'auto' },
  };
}

export function saveLocalGamificationState(
  uid: string | null | undefined,
  data: Partial<Pick<GamificationMePayload, 'weeklyCheckIn' | 'ownedMascots' | 'equippedMascot'>>
): void {
  const safeId = uid || 'guest';
  if (data.weeklyCheckIn) {
    writeLocalJson(`${LOCAL_WEEKLY_KEY_PREFIX}${safeId}`, data.weeklyCheckIn);
  }
  if (data.ownedMascots) {
    writeLocalJson(`${LOCAL_MASCOTS_KEY_PREFIX}${safeId}`, data.ownedMascots);
  }
  if (data.equippedMascot) {
    writeLocalJson(`${LOCAL_EQUIPPED_MASCOT_KEY_PREFIX}${safeId}`, data.equippedMascot);
  }
}

export async function fetchGamificationState(uid?: string | null): Promise<GamificationMePayload> {
  const local = loadLocalGamificationState(uid);
  try {
    const headers = await getBearerHeaders();
    const resp = await fetch('/api/gamification/me', { headers });
    if (!resp.ok) return local;
    const data = (await resp.json()) as {
      ok?: boolean;
      weeklyCheckIn?: unknown;
      ownedMascots?: unknown;
      equippedMascot?: unknown;
      festivalConfig?: FestivalConfigPayload;
    };
    if (!data.ok) return local;

    const serverWeekly = sanitizeWeeklyCheckInState(data.weeklyCheckIn);
    const mergedWeekly =
      serverWeekly.weekKey === local.weeklyCheckIn.weekKey &&
      local.weeklyCheckIn.claimedDays.length > serverWeekly.claimedDays.length
        ? local.weeklyCheckIn
        : serverWeekly;

    const serverOwned = sanitizeOwnedMascots(data.ownedMascots);
    const mergedOwned = Array.from(new Set([...DEFAULT_FREE_MASCOT_IDS, ...serverOwned, ...local.ownedMascots]));
    const equipped = normalizeMascotId(data.equippedMascot ?? local.equippedMascot);

    saveLocalGamificationState(uid, {
      weeklyCheckIn: mergedWeekly,
      ownedMascots: mergedOwned,
      equippedMascot: equipped,
    });

    return {
      weeklyCheckIn: mergedWeekly,
      ownedMascots: mergedOwned,
      equippedMascot: equipped,
      festivalConfig: {
        globalTheme: normalizeFestivalSelection(data.festivalConfig?.globalTheme),
        updatedAt: data.festivalConfig?.updatedAt,
        updatedBy: data.festivalConfig?.updatedBy,
      },
    };
  } catch {
    return local;
  }
}

export async function claimWeeklyCheckInOnServer(uid: string): Promise<{
  ok: boolean;
  dayClaimed?: number;
  coinsGranted?: number;
  aiCreditsGranted?: number;
  unlockedMascotId?: MascotId | null;
  weeklyCheckIn?: WeeklyCheckInState;
  ownedMascots?: MascotId[];
  message: string;
}> {
  const localFallback = () => {
    const local = loadLocalGamificationState(uid);
    const evalRes = evaluateWeeklyCheckInClaim({
      currentState: local.weeklyCheckIn,
      ownedMascots: local.ownedMascots,
      now: new Date(),
    });
    if (!evalRes.ok) {
      return { ok: false, message: evalRes.errorVi };
    }
    saveLocalGamificationState(uid, {
      weeklyCheckIn: evalRes.nextState,
      ownedMascots: evalRes.nextOwnedMascots,
    });
    return {
      ok: true,
      dayClaimed: evalRes.dayClaimed,
      coinsGranted: evalRes.coinsGranted,
      aiCreditsGranted: evalRes.aiCreditsGranted,
      unlockedMascotId: evalRes.unlockedMascotId,
      weeklyCheckIn: evalRes.nextState,
      ownedMascots: evalRes.nextOwnedMascots,
      message: evalRes.messageVi,
    };
  };

  try {
    const headers = await getBearerHeaders();
    const resp = await fetch('/api/gamification/weekly-checkin/claim', {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });
    if (resp.status === 404 || resp.status >= 500) {
      return localFallback();
    }
    const data = (await resp.json()) as {
      ok?: boolean;
      dayClaimed?: number;
      coinsGranted?: number;
      aiCreditsGranted?: number;
      unlockedMascotId?: MascotId | null;
      weeklyCheckIn?: WeeklyCheckInState;
      ownedMascots?: MascotId[];
      message?: string;
      error?: string;
    };
    if (!resp.ok || !data.ok) {
      return { ok: false, message: data.error || 'Không thể điểm danh lúc này.' };
    }
    const weeklyCheckIn = sanitizeWeeklyCheckInState(data.weeklyCheckIn);
    const ownedMascots = sanitizeOwnedMascots(data.ownedMascots);
    saveLocalGamificationState(uid, { weeklyCheckIn, ownedMascots });
    return {
      ok: true,
      dayClaimed: data.dayClaimed,
      coinsGranted: data.coinsGranted ?? 0,
      aiCreditsGranted: data.aiCreditsGranted ?? 0,
      unlockedMascotId: data.unlockedMascotId ?? null,
      weeklyCheckIn,
      ownedMascots,
      message: data.message || 'Điểm danh thành công!',
    };
  } catch {
    return localFallback();
  }
}

export async function recordUnlockedMascotOnServer(
  uid: string,
  mascotId: MascotId
): Promise<MascotId[]> {
  const local = loadLocalGamificationState(uid);
  const optimistic = Array.from(new Set([...local.ownedMascots, mascotId]));
  saveLocalGamificationState(uid, { ownedMascots: optimistic });
  try {
    const headers = await getBearerHeaders();
    const resp = await fetch('/api/gamification/mascots/unlock', {
      method: 'POST',
      headers,
      body: JSON.stringify({ mascotId }),
    });
    if (!resp.ok) return optimistic;
    const data = (await resp.json()) as { ok?: boolean; ownedMascots?: unknown };
    if (data.ok && Array.isArray(data.ownedMascots)) {
      const clean = sanitizeOwnedMascots(data.ownedMascots);
      saveLocalGamificationState(uid, { ownedMascots: clean });
      return clean;
    }
  } catch {
    // Keep optimistic local state
  }
  return optimistic;
}

export async function equipMascotOnServer(
  uid: string | null | undefined,
  mascotId: MascotId
): Promise<MascotId> {
  const cleanId = normalizeMascotId(mascotId);
  saveLocalGamificationState(uid, { equippedMascot: cleanId });
  if (!uid) return cleanId;
  try {
    const headers = await getBearerHeaders();
    await fetch('/api/gamification/mascots/equip', {
      method: 'POST',
      headers,
      body: JSON.stringify({ mascotId: cleanId }),
    });
  } catch {
    // Keep local state
  }
  return cleanId;
}

// --- Honor Roll (Vinh danh Học sinh) API ---

export async function fetchHonorRollRecords(): Promise<HonorRollRecord[]> {
  const cached = readLocalJson<HonorRollRecord[]>(LOCAL_HONOR_ROLL_KEY);
  const fallback =
    Array.isArray(cached) && cached.length > 0 ? cached : [...DEFAULT_SEED_HONOR_ROLL];
  try {
    const resp = await fetch('/api/honor-roll');
    if (!resp.ok) return fallback;
    const data = (await resp.json()) as { ok?: boolean; records?: unknown[] };
    if (!data.ok || !Array.isArray(data.records)) return fallback;
    const clean = data.records
      .map((r) => sanitizeHonorRollRecord(r))
      .filter((r): r is HonorRollRecord => r !== null);
    if (clean.length > 0) {
      writeLocalJson(LOCAL_HONOR_ROLL_KEY, clean);
      return clean;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function createHonorRollRecordOnServer(input: {
  studentName: string;
  studentCode?: string;
  school: string;
  grade: string;
  subject: CourseSubject;
  avatarId?: string;
  category: HonorAwardCategory;
  awardTitle: string;
  achievementDetail: string;
  commendationNote: string;
  scoreLabel?: string;
  nominatedByName: string;
  featured?: boolean;
}): Promise<{ ok: boolean; records?: HonorRollRecord[]; message: string }> {
  try {
    const headers = await getBearerHeaders();
    const resp = await fetch('/api/honor-roll', {
      method: 'POST',
      headers,
      body: JSON.stringify(input),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      records?: unknown[];
      error?: string;
    };
    if (!resp.ok || !data.ok) {
      return { ok: false, message: data.error || 'Không thể lưu mục vinh danh.' };
    }
    const clean = Array.isArray(data.records)
      ? data.records
          .map((r) => sanitizeHonorRollRecord(r))
          .filter((r): r is HonorRollRecord => r !== null)
      : [];
    if (clean.length > 0) writeLocalJson(LOCAL_HONOR_ROLL_KEY, clean);
    return {
      ok: true,
      records: clean,
      message: `Đã vinh danh học sinh ${input.studentName} lên Bảng Vàng thành công!`,
    };
  } catch {
    return { ok: false, message: 'Không thể kết nối máy chủ để lưu mục vinh danh.' };
  }
}

export async function deleteHonorRollRecordOnServer(
  recordId: string
): Promise<{ ok: boolean; records?: HonorRollRecord[]; message?: string }> {
  try {
    const headers = await getBearerHeaders();
    const resp = await fetch(`/api/honor-roll/${encodeURIComponent(recordId)}`, {
      method: 'DELETE',
      headers,
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      records?: unknown[];
      error?: string;
    };
    if (!resp.ok || !data.ok) {
      return { ok: false, message: data.error || 'Không thể xóa mục vinh danh.' };
    }
    const clean = Array.isArray(data.records)
      ? data.records
          .map((r) => sanitizeHonorRollRecord(r))
          .filter((r): r is HonorRollRecord => r !== null)
      : [];
    writeLocalJson(LOCAL_HONOR_ROLL_KEY, clean);
    return { ok: true, records: clean };
  } catch {
    return { ok: false, message: 'Lỗi kết nối máy chủ.' };
  }
}

export async function applaudHonorRollRecord(
  recordId: string
): Promise<{ ok: boolean; applauseCount?: number }> {
  try {
    const resp = await fetch(`/api/honor-roll/${encodeURIComponent(recordId)}/applaud`, {
      method: 'POST',
    });
    if (!resp.ok) return { ok: false };
    const data = (await resp.json()) as { ok?: boolean; applauseCount?: number };
    return { ok: Boolean(data.ok), applauseCount: data.applauseCount };
  } catch {
    return { ok: false };
  }
}

// --- Vietnam Festival Theme Preferences ---

export function loadLocalFestivalOverride(): FestivalThemeSelection | null {
  const saved = readLocalJson<string>(LOCAL_FESTIVAL_PREF_KEY);
  return saved ? normalizeFestivalSelection(saved) : null;
}

export function saveLocalFestivalOverride(selection: FestivalThemeSelection | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (selection === null) {
      window.localStorage.removeItem(LOCAL_FESTIVAL_PREF_KEY);
    } else {
      window.localStorage.setItem(LOCAL_FESTIVAL_PREF_KEY, JSON.stringify(selection));
    }
  } catch {
    // Ignore
  }
}

export function loadFestivalEffectsEnabled(): boolean {
  const saved = readLocalJson<boolean>(LOCAL_FESTIVAL_EFFECTS_KEY);
  return saved === null ? true : Boolean(saved);
}

export function saveFestivalEffectsEnabled(enabled: boolean): void {
  writeLocalJson(LOCAL_FESTIVAL_EFFECTS_KEY, Boolean(enabled));
}

export async function updateGlobalFestivalThemeOnServer(
  globalTheme: FestivalThemeSelection
): Promise<{ ok: boolean; config?: FestivalConfigPayload; message: string }> {
  try {
    const headers = await getBearerHeaders();
    const resp = await fetch('/api/festival-theme', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ globalTheme }),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      config?: FestivalConfigPayload;
      error?: string;
    };
    if (!resp.ok || !data.ok) {
      return {
        ok: false,
        message: data.error || 'Không thể cập nhật giao diện lễ hội toàn hệ thống.',
      };
    }
    return {
      ok: true,
      config: data.config,
      message: 'Đã lưu giao diện lễ hội mặc định cho toàn bộ học sinh & giáo viên!',
    };
  } catch {
    return { ok: false, message: 'Không thể kết nối máy chủ.' };
  }
}

export { createEmptyWeeklyCheckInState };
