import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bot,
  CalendarCheck2,
  ChevronDown,
  MessageCircle,
  Rotate3d,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { BotMood } from './BotMascot3D';
import { SteamMascot3DCanvas } from './SteamMascot3DCanvas';
import { CourseSubject, SUBJECT_INFO, UserRole } from '../types/exam';
import {
  MASCOT_CATALOG,
  MASCOT_CATALOG_MAP,
  MascotId,
  isMascotOwned,
} from '../utils/weeklyLoginAndMascots';

interface GuideBubbleState {
  title: string;
  message: string;
  source: 'hover' | 'idle' | 'chat';
}

interface InteractiveSteamMascotProps {
  role?: UserRole;
  isGuest?: boolean;
  isSignedIn: boolean;
  userName?: string;
  activeSubject?: CourseSubject;
  badgeCount?: number;
  badgeTitle?: string;
  equippedMascot?: MascotId;
  ownedMascots?: MascotId[];
  onEquipMascot?: (mascotId: MascotId) => void;
  onOpenMascotStore?: () => void;
  weeklyCanClaimToday?: boolean;
  onOpenWeeklyCheckIn?: () => void;
  onOpenFullChatbot: () => void;
  onOpenRating: () => void;
}

const IDLE_TIPS_BY_ROLE: Record<'guest' | UserRole, Array<{ title: string; message: string }>> = {
  guest: [
    {
      title: 'Linh vật 3D SteamLab TL',
      message:
        'Rê chuột vào từng nút hoặc thẻ môn học để mình hướng dẫn trực tiếp! Bạn có thể kéo để xoay 3D hoặc chạm vào mình để trò chuyện.',
    },
    {
      title: 'Hệ thống 3 Môn học HKICO',
      message:
        'Đầy đủ 3 lộ trình Scratch (Lớp 2–4), Blockly (Lớp 5–7) và Python (Lớp 8–12). Hãy trỏ vào từng thẻ môn học để xem nội dung chi tiết nhé!',
    },
  ],
  student: [
    {
      title: 'Người bạn đồng hành 3D STTL',
      message:
        'Điểm danh 7 ngày mỗi tuần để nhận Xu và Linh vật 3D Rồng Hoàng Kim cực xịn — thay thế trực tiếp cho mình ở góc phải màn hình!',
    },
  ],
  parent: [
    {
      title: 'Đồng hành cùng Phụ huynh',
      message:
        'Phụ huynh có thể theo dõi điểm số, chuỗi Streak, huy hiệu, chuyên đề con cần ôn và hỗ trợ khóa học trực tiếp tại đây!',
    },
  ],
  teacher: [
    {
      title: 'Đồng hành cùng Thầy/Cô',
      message:
        'Thầy/Cô có thể tạo Vinh danh Học sinh mới ngay tại mục Bảng Vàng Vinh Danh hoặc quản lý lớp & kho tài liệu giảng dạy.',
    },
  ],
  superadmin: [
    {
      title: 'Cố vấn Điều hành Superadmin',
      message:
        'Bạn có thể đổi Giao diện Lễ hội Việt Nam cho toàn hệ thống ngay trên thanh điều hướng và duyệt Vinh danh Học sinh.',
    },
  ],
};

function generateMascotQuickReply(
  input: string,
  context: { userName?: string; activeSubject?: CourseSubject; isSignedIn: boolean; mascotName: string }
): string {
  const q = input.trim().toLowerCase();
  const subjLabel = SUBJECT_INFO[context.activeSubject ?? 'blockly'].label;
  const greeting = context.userName ? `Bạn ${context.userName} ơi, ` : '';

  if (q.includes('điểm') || q.includes('tính điểm') || q.includes('+4') || q.includes('-1')) {
    return `${greeting}HKICO chấm điểm theo chuẩn quốc tế: mỗi câu đúng +4 điểm (hoặc theo trọng số phần A/B/C), bỏ trống 0 điểm, và chọn sai bị trừ -1 điểm! Vì vậy câu nào chưa chắc chắn, em có thể đánh dấu cờ xem lại trước khi nộp nhé.`;
  }
  if (
    q.includes('xu') ||
    q.includes('điểm danh') ||
    q.includes('7 ngày') ||
    q.includes('mascot') ||
    q.includes('linh vật') ||
    q.includes('cửa hàng')
  ) {
    return `${greeting}bây giờ Xu nhận qua Bảng Đăng nhập 7 ngày theo tuần (Ngày 1 → Ngày 7 tăng dần Xu & lượt AI Pro). Đặc biệt điểm danh đủ Ngày 7 sẽ được tặng miễn phí Linh vật 3D Rồng Vàng Hoàng Kim, hoặc em có thể dùng Xu mua các Mascot 3D khác trong Cửa hàng để thay thế ở góc phải màn hình nhé!`;
  }
  if (q.includes('vinh danh') || q.includes('bảng vàng')) {
    return `${greeting}hãy vào mục "Thành tích & Xếp hạng → Vinh danh Học sinh" để ngắm Bục Top 3 Huy chương và gửi tràng pháo tay cổ vũ các bạn học sinh xuất sắc nhé!`;
  }
  if (q.includes('bắt đầu') || q.includes('học') || q.includes('ôn') || q.includes('thi') || q.includes('môn')) {
    return `${greeting}lộ trình chuẩn nhất cho môn ${subjLabel} là: (1) Xem 1–2 chuyên đề ở "Ôn luyện kiến thức", (2) Làm thử chế độ "Luyện tập" để xem lời giải ngay từng câu, rồi (3) Thử sức "Thi thử thời gian thực" để đo huy chương dự kiến!`;
  }
  if (q.includes('đăng nhập') || q.includes('mã học sinh') || q.includes('mật khẩu')) {
    return 'Học sinh đăng nhập bằng Mã học sinh (dạng TE-XXXXXX) và mật khẩu do Giáo viên cấp. Giáo viên và Superadmin đăng nhập bằng nút Google đã được phân quyền nhé!';
  }
  if (q.includes('đánh giá') || q.includes('sao') || q.includes('góp ý')) {
    return 'Bạn bấm nút "Đánh giá ★" màu vàng cam ngay phía trên linh vật 3D để chấm từ 1★ đến 5★ nhé! Superadmin luôn lắng nghe và chăm sóc tận tâm mọi góp ý của học sinh & giáo viên.';
  }
  return `${greeting}mình là ${context.mascotName}! Mình đã ghi nhận câu hỏi "${input.trim()}" — bạn có thể kéo xoay mô hình 3D của mình 360° hoặc bấm "Gia sư AI 3D" bên dưới để hỏi chi tiết bài tập nhé!`;
}

export const InteractiveSteamMascot: React.FC<InteractiveSteamMascotProps> = ({
  role = 'student',
  isGuest = false,
  isSignedIn,
  userName,
  activeSubject = 'blockly',
  badgeCount = 0,
  badgeTitle,
  equippedMascot,
  ownedMascots = ['owl', 'bot'],
  onEquipMascot,
  onOpenMascotStore,
  weeklyCanClaimToday = false,
  onOpenWeeklyCheckIn,
  onOpenFullChatbot,
  onOpenRating,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [localModelType, setLocalModelType] = useState<MascotId>('owl');
  const activeMascotId: MascotId = equippedMascot ?? localModelType;
  const activeMascotMeta = MASCOT_CATALOG_MAP.get(activeMascotId) ?? MASCOT_CATALOG[0];
  const isSuperadmin = role === 'superadmin';

  const ownedMascotItems = MASCOT_CATALOG.filter((m) =>
    isMascotOwned(m.id, ownedMascots, isSuperadmin)
  );

  const [chatOpen, setChatOpen] = useState(false);
  const [bubbleDismissed, setBubbleDismissed] = useState(true);
  const [mood, setMood] = useState<BotMood>('idle');
  const [pokeIndex, setPokeIndex] = useState(0);
  const [guideBubble, setGuideBubble] = useState<GuideBubbleState>(() => {
    const pool = IDLE_TIPS_BY_ROLE[isGuest || !isSignedIn ? 'guest' : role];
    return { ...pool[0], source: 'idle' };
  });

  const [miniMessages, setMiniMessages] = useState<Array<{ id: string; sender: 'bot' | 'user'; text: string }>>([
    {
      id: 'init',
      sender: 'bot',
      text: isSignedIn
        ? `Xin chào ${userName || 'bạn'}! Mình là ${activeMascotMeta.name}. Kéo xoay mình 360° hoặc vào Cửa hàng để sưu tầm thêm các Linh vật Mascot 3D siêu ngầu nhé!`
        : 'Chào mừng đến với SteamLab TL · steamlabtl.online! Hãy kéo mình để xoay 360°, hoặc rê chuột vào các môn học & nút chức năng trên trang để mình giải thích ngay!',
    },
  ]);
  const [miniInput, setMiniInput] = useState('');
  const hoverClearTimerRef = useRef<number | null>(null);
  const lastHoveredGuideRef = useRef<string>('');

  useEffect(() => {
    const handlePointerGuide = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;
      const guidedEl = target.closest<HTMLElement>('[data-mascot-guide]');
      if (!guidedEl) return;

      const msg = guidedEl.getAttribute('data-mascot-guide')?.trim();
      if (!msg) return;
      const title =
        guidedEl.getAttribute('data-mascot-title')?.trim() || activeMascotMeta.name;

      if (hoverClearTimerRef.current) {
        window.clearTimeout(hoverClearTimerRef.current);
        hoverClearTimerRef.current = null;
      }

      if (lastHoveredGuideRef.current !== `${title}::${msg}`) {
        lastHoveredGuideRef.current = `${title}::${msg}`;
        setGuideBubble({ title, message: msg, source: 'hover' });
        setBubbleDismissed(false);
        setMood('happy');
      }
    };

    const handlePointerOut = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;
      const guidedEl = target.closest<HTMLElement>('[data-mascot-guide]');
      if (!guidedEl) return;
      const related = event.relatedTarget as HTMLElement | null;
      if (related && guidedEl.contains(related)) return;

      if (hoverClearTimerRef.current) window.clearTimeout(hoverClearTimerRef.current);
      hoverClearTimerRef.current = window.setTimeout(() => {
        lastHoveredGuideRef.current = '';
        setBubbleDismissed(true);
        setMood('idle');
      }, 1800);
    };

    document.addEventListener('mouseover', handlePointerGuide, { passive: true });
    document.addEventListener('focusin', handlePointerGuide, { passive: true });
    document.addEventListener('mouseout', handlePointerOut, { passive: true });
    return () => {
      document.removeEventListener('mouseover', handlePointerGuide);
      document.removeEventListener('focusin', handlePointerGuide);
      document.removeEventListener('mouseout', handlePointerOut);
      if (hoverClearTimerRef.current) window.clearTimeout(hoverClearTimerRef.current);
    };
  }, [activeMascotMeta.name]);

  const handleSelectMascot = (id: MascotId) => {
    setLocalModelType(id);
    onEquipMascot?.(id);
    setMood('happy');
    const chosen = MASCOT_CATALOG_MAP.get(id);
    if (chosen) {
      setMiniMessages((prev) => [
        ...prev.slice(-7),
        {
          id: `equip_${Date.now()}`,
          sender: 'bot',
          text: chosen.pokeGreetings[0] ?? `Đã trang bị ${chosen.name}!`,
        },
      ]);
    }
  };

  const handleSendMiniChat = (textToSend?: string) => {
    const clean = (textToSend ?? miniInput).trim();
    if (!clean) return;
    const userMsg = { id: `u_${Date.now()}`, sender: 'user' as const, text: clean };
    const replyText = generateMascotQuickReply(clean, {
      userName,
      activeSubject,
      isSignedIn,
      mascotName: activeMascotMeta.name,
    });
    const botMsg = { id: `b_${Date.now() + 1}`, sender: 'bot' as const, text: replyText };
    setMiniMessages((prev) => [...prev.slice(-8), userMsg, botMsg]);
    if (!textToSend) setMiniInput('');
    setMood('happy');
  };

  const handleMascot3DPoke = () => {
    setMood('happy');
    const greetings = activeMascotMeta.pokeGreetings;
    const msg =
      greetings[pokeIndex % Math.max(1, greetings.length)] ??
      `Xin chào! Bạn vừa chạm vào ${activeMascotMeta.name}!`;
    setPokeIndex((n) => n + 1);
    setMiniMessages((prev) => [
      ...prev.slice(-7),
      {
        id: `poke_${Date.now()}`,
        sender: 'bot',
        text: msg,
      },
    ]);
  };

  return (
    <div className="fixed bottom-3 right-3 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-1.5rem)]">
      {/* Interactive 3D Mascot Drawer & Mini Chat */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.94 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-[348px] sm:w-[392px] rounded-3xl border border-sky-200/90 bg-white shadow-[0_24px_60px_-14px_rgba(11,34,66,0.38)] overflow-hidden"
          >
            {/* Interactive WebGL 3D Mascot Stage Header */}
            <div className="steam-hero-mesh px-4 py-3 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-[104px] w-[104px] rounded-2xl bg-gradient-to-br from-sky-950/80 via-[#0B2242] to-sky-900/80 border border-sky-300/35 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                  <SteamMascot3DCanvas
                    modelType={activeMascotId}
                    mood={mood}
                    size={104}
                    interactive={true}
                    onInteract={handleMascot3DPoke}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-extrabold truncate">
                      {activeMascotMeta.name}
                    </span>
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  </div>
                  <p className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    <Rotate3d className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {activeMascotMeta.rarityLabel}
                  </p>
                  <p className="text-[11px] text-sky-100 leading-snug">
                    Kéo xoay 360° hoặc chạm vào mình để nhận lời chúc!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Thu gọn Linh vật 3D"
                className="self-start rounded-xl bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer shrink-0"
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Owned Mascots Switcher + Store CTA */}
            <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-600">
                  Linh vật đã sở hữu ({ownedMascotItems.length}/{MASCOT_CATALOG.length}):
                </span>
                {onOpenMascotStore && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatOpen(false);
                      onOpenMascotStore();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 font-extrabold text-amber-900 hover:bg-amber-200 transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                    Mua thêm Mascot
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {ownedMascotItems.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMascot(m.id)}
                    className={`rounded-lg px-2.5 py-1 font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeMascotId === m.id
                        ? 'bg-[#0B2242] text-amber-300 shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {m.shortName}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Weekly Check-in Callout if available today */}
            {weeklyCanClaimToday && onOpenWeeklyCheckIn && (
              <button
                type="button"
                onClick={() => {
                  setChatOpen(false);
                  onOpenWeeklyCheckIn();
                }}
                className="w-full bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-left hover:from-amber-100 hover:to-orange-100 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-amber-950">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                  Hôm nay bạn chưa điểm danh 7 ngày nhận Xu!
                </span>
                <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white shrink-0">
                  Nhận ngay
                </span>
              </button>
            )}

            {/* Chat Feed */}
            <div className="p-3.5 max-h-48 overflow-y-auto space-y-2.5 bg-slate-50/50 text-xs">
              {miniMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-[#0099D6] text-white font-medium rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Prompts */}
            <div className="px-3 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5">
              {[
                'Điểm danh 7 ngày nhận Mascot?',
                'Cách tính điểm HKICO?',
                'Bảng Vàng Vinh Danh ở đâu?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSendMiniChat(prompt)}
                  className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-900 hover:bg-sky-100 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Mini Input + Deep AI Tutor & Star Rating Launch */}
            <div className="p-3 border-t border-slate-200 bg-white space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMiniChat();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={miniInput}
                  onChange={(e) => setMiniInput(e.target.value)}
                  placeholder={`Nhắn trò chuyện với ${activeMascotMeta.shortName}...`}
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0099D6] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Gửi tin nhắn cho Linh vật 3D"
                  className="rounded-xl bg-[#0099D6] p-2 text-white hover:bg-[#0284C7] cursor-pointer shrink-0"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setChatOpen(false);
                    onOpenFullChatbot();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl steam-cta-cyan py-2 px-2.5 text-xs font-extrabold text-white cursor-pointer"
                >
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Gia sư AI 3D</span>
                  {badgeCount > 0 && (
                    <span className="rounded-md bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-slate-950 tabular-nums">
                      {badgeCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChatOpen(false);
                    onOpenRating();
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-xl steam-cta-orange py-2 px-3 text-xs font-extrabold text-slate-950 cursor-pointer shrink-0"
                >
                  <Star className="h-3.5 w-3.5 fill-slate-950 text-slate-950" aria-hidden="true" />
                  <span>Đánh giá</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Context-Aware Hover Guide Bubble */}
      <AnimatePresence mode="wait">
        {!chatOpen && !bubbleDismissed && (
          <motion.div
            key={`${guideBubble.title}-${guideBubble.message.slice(0, 20)}`}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="w-[275px] sm:w-[315px] rounded-2xl border border-sky-200/95 bg-white/95 backdrop-blur-md p-3 shadow-[0_14px_34px_-10px_rgba(11,34,66,0.28)] text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 font-extrabold text-[#0B2242]">
                <Volume2 className="h-3.5 w-3.5 text-[#FF8800] shrink-0" aria-hidden="true" />
                <span className="truncate">{guideBubble.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setBubbleDismissed(true)}
                aria-label="Ẩn gợi ý hướng dẫn"
                className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-[11.5px] text-slate-700 leading-relaxed">
              {guideBubble.message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Vertical Corner Dock */}
      <div className="flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={onOpenRating}
          data-mascot-title="Đánh giá Website 1–5 Sao"
          data-mascot-guide="Bấm để chấm điểm trải nghiệm từ 1★ đến 5★. Dưới 3★ Superadmin sẽ hỏi thăm ngay để phục vụ bạn tận tâm!"
          aria-label="Đánh giá website 1 đến 5 sao"
          title="Đánh giá 1–5 sao"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl steam-cta-orange text-slate-950 cursor-pointer shrink-0"
        >
          <Star className="h-4 w-4 fill-slate-950 text-slate-950" aria-hidden="true" />
        </button>

        {/* Real Interactive WebGL 3D Mascot Avatar Trigger */}
        <button
          type="button"
          onClick={() => {
            setChatOpen((v) => !v);
            setBubbleDismissed(true);
            setMood('happy');
          }}
          aria-label={`Mở Linh vật 3D ${activeMascotMeta.name} SteamLab TL`}
          title={`${activeMascotMeta.name} — Bấm để trò chuyện hoặc đổi Mascot 3D`}
          className={`relative group h-14 w-14 rounded-2xl border-2 ${
            activeMascotMeta.rarity === 'mythic'
              ? 'border-amber-400 bg-gradient-to-br from-amber-950 via-[#0B2242] to-red-900'
              : activeMascotMeta.rarity === 'festival'
                ? 'border-rose-400 bg-gradient-to-br from-rose-950 via-[#0B2242] to-emerald-900'
                : 'border-[#0099D6] bg-gradient-to-br from-[#0B2242] via-[#0F315E] to-[#0099D6]'
          } shadow-[0_12px_26px_-8px_rgba(11,34,66,0.5)] cursor-pointer flex items-center justify-center shrink-0 overflow-visible hover:scale-105 transition-transform`}
        >
          {!prefersReducedMotion && (
            <span className="pointer-events-none absolute -inset-1 rounded-3xl border border-amber-400/50 animate-pulse" />
          )}
          <div className="h-12 w-12 rounded-xl overflow-hidden pointer-events-none flex items-center justify-center">
            {chatOpen ? (
              <MessageCircle className="h-5 w-5 text-amber-300" aria-hidden="true" />
            ) : (
              <SteamMascot3DCanvas
                modelType={activeMascotId}
                mood={mood}
                size={48}
                interactive={false}
              />
            )}
          </div>
          {weeklyCanClaimToday ? (
            <span
              title="Điểm danh 7 ngày hôm nay đang chờ nhận!"
              className="absolute -top-1.5 -left-1.5 inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950 shadow-xs"
            >
              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
              Quà
            </span>
          ) : badgeCount > 0 ? (
            <span
              title={badgeTitle}
              className="absolute -top-1.5 -left-1.5 inline-flex items-center justify-center rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-slate-950 shadow-xs tabular-nums"
            >
              {badgeCount}
            </span>
          ) : (
            <span className="absolute -top-1.5 -left-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#FF8800] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-xs">
              <Rotate3d className="h-2.5 w-2.5" aria-hidden="true" />
              3D
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
