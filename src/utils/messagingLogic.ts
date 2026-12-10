import type { AvatarId, ClassGroup, UserRole } from '../types/exam';

export interface ChatParticipantProfile {
  uid: string;
  fullName: string;
  role: UserRole;
  accountCode: string;
  avatarId?: AvatarId;
  teacherUid?: string;
  createdByUid?: string;
  classId?: string;
  linkedStudentUid?: string;
  linkedStudentCode?: string;
  updatedAt?: string;
}

export type DisappearingMode = 'off' | '24h';

export const MESSAGE_24H_MS = 24 * 60 * 60 * 1000;

export interface DirectThreadRecord {
  id: string;
  participantUids: [string, string];
  participantRoles: Record<string, UserRole>;
  participantNames: Record<string, string>;
  participantCodes: Record<string, string>;
  participantAvatars?: Record<string, AvatarId>;
  contextLabel?: string;
  disappearingMode?: DisappearingMode;
  lastMessageText: string;
  lastMessageSenderUid: string;
  lastMessageAt: string;
  lastReadAtBy?: Record<string, string>;
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageSenderName?: string;
  pinnedBy?: Record<string, boolean>;
  archivedBy?: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessageRecord {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  mediaType?: '' | 'image' | 'audio';
  mediaDataUrl?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  mediaDurationSec?: number;
  attachedQuestionId?: string;
  replyToId?: string;
  replyToSenderName?: string;
  replyToPreview?: string;
  reactions?: Record<string, string>;
  expiresAt?: string;
  deletedFor?: Record<string, boolean>;
  unsentForAll?: boolean;
  unsentAt?: string;
  unsentByUid?: string;
  createdAt: string;
}

export interface AuthorizedContact extends ChatParticipantProfile {
  relationLabel: string;
  priority: number; // lower = higher in contact list
}

export interface ClassChatRoomRecord {
  id: string;
  classId: string;
  className: string;
  classCode: string;
  teacherUid?: string;
  teacherName?: string;
  lastMessageText: string;
  lastMessageSenderUid: string;
  lastMessageSenderName: string;
  lastMessageAt: string;
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageSenderName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassChatMessageRecord {
  id: string;
  classId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  senderAvatarId?: AvatarId;
  text: string;
  mediaType?: '' | 'image' | 'audio';
  mediaDataUrl?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  mediaDurationSec?: number;
  attachedQuestionId?: string;
  replyToId?: string;
  replyToSenderName?: string;
  replyToPreview?: string;
  unsentForAll?: boolean;
  unsentAt?: string;
  unsentByUid?: string;
  createdAt: string;
}

export interface AuthorizedClassRoom {
  id: string;
  classId: string;
  className: string;
  classCode: string;
  teacherUid: string;
  teacherName: string;
  memberCount: number;
  canModerate: boolean;
}

export const ROLE_DISPLAY_VI: Record<UserRole, string> = {
  student: 'Học sinh',
  parent: 'Phụ huynh',
  teacher: 'Giáo viên',
  superadmin: 'Quản trị viên',
};

/**
 * Deterministic canonical 1-to-1 thread ID so two users always share one thread.
 */
export function buildDirectThreadId(uidA: string, uidB: string): string {
  const a = String(uidA || '').trim();
  const b = String(uidB || '').trim();
  if (!a || !b || a === b) return '';
  const [first, second] = a < b ? [a, b] : [b, a];
  return `dm_${first}__${second}`;
}

/**
 * Checks whether a role pair is structurally allowed to exchange direct messages.
 * Safety guardrail: students cannot DM other students, and parents cannot DM other parents.
 */
export function isRolePairAllowed(roleA: UserRole, roleB: UserRole): boolean {
  if (roleA === 'superadmin' || roleB === 'superadmin') return true;
  if (roleA === 'teacher' && roleB === 'teacher') return true;
  if (
    (roleA === 'teacher' && (roleB === 'student' || roleB === 'parent')) ||
    (roleB === 'teacher' && (roleA === 'student' || roleA === 'parent'))
  ) {
    return true;
  }
  if (
    (roleA === 'parent' && roleB === 'student') ||
    (roleB === 'parent' && roleA === 'student')
  ) {
    return true;
  }
  return false;
}

/**
 * Resolves the strict homeroom teacher UID ("Giáo viên chủ nhiệm") for a student.
 * Priority: class teacher (from `actor.classId`) -> direct `actor.teacherUid`.
 * Never falls back to `'self_register'` or unrelated teachers.
 */
export function getHomeroomTeacherUidForStudent(
  student: ChatParticipantProfile,
  classes: ClassGroup[]
): string | undefined {
  if (student.classId) {
    const cls = classes.find((c) => c.id === student.classId);
    if (cls?.teacherUid) return cls.teacherUid;
    if (cls?.teacherId) return cls.teacherId;
  }
  if (student.teacherUid && student.teacherUid !== 'self_register') {
    return student.teacherUid;
  }
  return undefined;
}

function getTeacherUidForStudent(
  student: ChatParticipantProfile,
  classes: ClassGroup[]
): string | undefined {
  const homeroom = getHomeroomTeacherUidForStudent(student, classes);
  if (homeroom) return homeroom;
  if (student.createdByUid && student.createdByUid !== 'self_register') {
    return student.createdByUid;
  }
  return undefined;
}

/**
 * Evaluates whether `actor` is authorized to start/send direct messages to `target`
 * based on HKICO role hierarchy, teacher-class assignment, and parent-child linkage.
 */
export function evaluateMessagingPermission(
  actor: ChatParticipantProfile,
  target: ChatParticipantProfile,
  allProfiles: ChatParticipantProfile[],
  classes: ClassGroup[]
): { allowed: boolean; relationLabel: string; priority: number } {
  if (!actor.uid || !target.uid || actor.uid === target.uid) {
    return { allowed: false, relationLabel: '', priority: 99 };
  }

  if (!isRolePairAllowed(actor.role, target.role)) {
    return { allowed: false, relationLabel: '', priority: 99 };
  }

  const classMap = new Map(classes.map((c) => [c.id, c]));
  const profileMap = new Map(allProfiles.map((p) => [p.uid, p]));

  // 1. Student strict rule: ONLY direct-message their homeroom teacher ("Giáo viên chủ nhiệm").
  //    Peer & class collaboration happens exclusively inside their authorized Class Group Chat ("Nhóm lớp").
  if (actor.role === 'student') {
    if (target.role === 'teacher') {
      const homeroomTeacherUid = getHomeroomTeacherUidForStudent(actor, classes);
      if (homeroomTeacherUid && target.uid === homeroomTeacherUid) {
        const cls = actor.classId ? classMap.get(actor.classId) : undefined;
        return {
          allowed: true,
          relationLabel: cls ? `Giáo viên chủ nhiệm · ${cls.className}` : 'Giáo viên chủ nhiệm',
          priority: 1,
        };
      }
    }
    return { allowed: false, relationLabel: '', priority: 99 };
  }

  // 2. Superadmin can reach everyone across all roles
  if (actor.role === 'superadmin') {
    if (target.role === 'teacher') {
      return { allowed: true, relationLabel: 'Giáo viên hệ thống', priority: 1 };
    }
    if (target.role === 'parent') {
      const child = target.linkedStudentUid ? profileMap.get(target.linkedStudentUid) : undefined;
      return {
        allowed: true,
        relationLabel: child ? `Phụ huynh của ${child.fullName}` : 'Phụ huynh',
        priority: 2,
      };
    }
    if (target.role === 'student') {
      const cls = target.classId ? classMap.get(target.classId) : undefined;
      return {
        allowed: true,
        relationLabel: cls ? `Học sinh · ${cls.className}` : 'Học sinh',
        priority: 3,
      };
    }
    return { allowed: true, relationLabel: 'Đồng quản trị', priority: 0 };
  }

  // 3. Non-student roles (teacher & parent) can message Superadmin (support desk)
  if (target.role === 'superadmin') {
    return { allowed: true, relationLabel: 'Hỗ trợ & Quản trị SteamLab TL', priority: 4 };
  }

  // 4. Teacher rules
  if (actor.role === 'teacher') {
    const ownedClassIds = new Set(
      classes
        .filter(
          (c) =>
            c.teacherUid === actor.uid ||
            c.teacherId === actor.uid ||
            c.createdByUid === actor.uid
        )
        .map((c) => c.id)
    );

    const isMyStudent = (st: ChatParticipantProfile): boolean =>
      st.role === 'student' &&
      (st.teacherUid === actor.uid ||
        st.createdByUid === actor.uid ||
        (Boolean(st.classId) && ownedClassIds.has(st.classId!)));

    if (target.role === 'student' && isMyStudent(target)) {
      const cls = target.classId ? classMap.get(target.classId) : undefined;
      return {
        allowed: true,
        relationLabel: cls ? `Học sinh · ${cls.className}` : 'Học sinh phụ trách',
        priority: 1,
      };
    }

    if (target.role === 'parent') {
      const child = target.linkedStudentUid ? profileMap.get(target.linkedStudentUid) : undefined;
      const directlyOwned =
        target.teacherUid === actor.uid || target.createdByUid === actor.uid;
      if (directlyOwned || (child && isMyStudent(child))) {
        return {
          allowed: true,
          relationLabel: child ? `Phụ huynh của ${child.fullName}` : 'Phụ huynh lớp phụ trách',
          priority: 2,
        };
      }
      return { allowed: false, relationLabel: '', priority: 99 };
    }

    if (target.role === 'teacher') {
      return { allowed: true, relationLabel: 'Giáo viên đồng nghiệp', priority: 3 };
    }
  }

  // 5. Parent rules
  if (actor.role === 'parent') {
    if (target.role === 'student' && actor.linkedStudentUid === target.uid) {
      return { allowed: true, relationLabel: 'Con của bạn', priority: 1 };
    }

    if (target.role === 'teacher') {
      const linkedChild = actor.linkedStudentUid
        ? profileMap.get(actor.linkedStudentUid)
        : undefined;
      const childTeacherUid = linkedChild
        ? getTeacherUidForStudent(linkedChild, classes)
        : undefined;
      const isChildTeacher =
        actor.teacherUid === target.uid ||
        actor.createdByUid === target.uid ||
        childTeacherUid === target.uid;
      // If parent has no explicitly assigned teacher yet (self-registered), still allow contacting
      // teachers so they can ask for class placement guidance.
      if (isChildTeacher || (!actor.teacherUid && !childTeacherUid)) {
        return {
          allowed: true,
          relationLabel: isChildTeacher ? 'Giáo viên phụ trách của con' : 'Giáo viên tư vấn HKICO',
          priority: 2,
        };
      }
      return { allowed: false, relationLabel: '', priority: 99 };
    }
  }

  return { allowed: false, relationLabel: '', priority: 99 };
}

/**
 * Returns the sorted, deduplicated authorized contact list for the current user.
 */
export function buildAuthorizedContacts(
  actor: ChatParticipantProfile,
  allProfiles: ChatParticipantProfile[],
  classes: ClassGroup[]
): AuthorizedContact[] {
  const seen = new Set<string>();
  const contacts: AuthorizedContact[] = [];

  for (const candidate of allProfiles) {
    if (!candidate.uid || seen.has(candidate.uid)) continue;
    const perm = evaluateMessagingPermission(actor, candidate, allProfiles, classes);
    if (perm.allowed) {
      seen.add(candidate.uid);
      contacts.push({
        ...candidate,
        relationLabel: perm.relationLabel,
        priority: perm.priority,
      });
    }
  }

  return contacts.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.fullName.localeCompare(b.fullName, 'vi');
  });
}

/**
 * Determines whether a thread currently has unread messages for `myUid`.
 */
export function isThreadUnreadForUser(thread: DirectThreadRecord, myUid: string): boolean {
  if (!thread.lastMessageAt || !thread.lastMessageSenderUid) return false;
  if (thread.lastMessageSenderUid === myUid) return false;
  const lastRead = thread.lastReadAtBy?.[myUid];
  if (!lastRead) return true;
  return thread.lastMessageAt > lastRead;
}

export function countUnreadThreads(threads: DirectThreadRecord[], myUid: string): number {
  return threads.reduce(
    (acc, t) =>
      acc + (!t.archivedBy?.[myUid] && isThreadUnreadForUser(t, myUid) ? 1 : 0),
    0
  );
}

/**
 * Checks whether the peer has seen our latest message in the thread.
 */
export function isLastMessageSeenByPeer(
  thread: DirectThreadRecord | null,
  myUid: string,
  peerUid: string
): boolean {
  if (!thread || !thread.lastMessageAt) return false;
  if (thread.lastMessageSenderUid !== myUid) return false;
  const peerRead = thread.lastReadAtBy?.[peerUid];
  if (!peerRead) return false;
  return peerRead >= thread.lastMessageAt;
}

/**
 * Formats a Vietnamese date divider label ("Hôm nay", "Hôm qua", or "dd/mm/yyyy").
 */
export function formatMessageDateDivider(iso: string, nowDate: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const startOfDay = (dt: Date) =>
    new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((startOfDay(nowDate) - startOfDay(d)) / 86_400_000);
  if (diffDays === 0) return 'Hôm nay';
  if (diffDays === 1) return 'Hôm qua';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const QUICK_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '👏', '🔥'] as const;

export const COMPOSER_EMOJI_SET = [
  '😊', '👍', '❤️', '🎉', '🔥', '👏', '💡', '✅',
  '🤔', '😅', '🙌', '⭐', '📚', '💻', '🏆', '🙏',
] as const;

/**
 * Checks whether a 24h disappearing message has expired at `nowMs`.
 */
export function isMessageExpired(msg: DirectMessageRecord, nowMs: number = Date.now()): boolean {
  if (!msg.expiresAt) return false;
  const exp = Date.parse(msg.expiresAt);
  if (!Number.isFinite(exp)) return false;
  return nowMs >= exp;
}

/**
 * Checks whether a message should still be displayed to `myUid`
 * (filters out expired 24h messages and messages deleted via "Chỉ mình bạn").
 */
export function isMessageVisibleForUser(
  msg: DirectMessageRecord,
  myUid: string,
  nowMs: number = Date.now()
): boolean {
  if (msg.deletedFor?.[myUid]) return false;
  if (isMessageExpired(msg, nowMs)) return false;
  return true;
}

/**
 * Evaluates whether `myUid` can unsend `msg` for everyone ("Tất cả").
 * Rule: Only the sender (or superadmin) AND strictly within 24 hours of sending,
 * and not already unsent. After 24h, recall is locked — user can only delete for themselves.
 */
export function evaluateUnsendForEveryone(
  msg: DirectMessageRecord,
  myUid: string,
  myRole: UserRole,
  nowMs: number = Date.now()
): { allowed: boolean; remainingMs: number; reasonVi: string } {
  if (msg.unsentForAll) {
    return { allowed: false, remainingMs: 0, reasonVi: 'Tin nhắn này đã được thu hồi trước đó.' };
  }
  if (msg.senderUid !== myUid && myRole !== 'superadmin') {
    return {
      allowed: false,
      remainingMs: 0,
      reasonVi: 'Bạn chỉ có thể thu hồi tin nhắn do chính mình gửi.',
    };
  }
  const createdMs = Date.parse(msg.createdAt);
  if (!Number.isFinite(createdMs)) {
    return { allowed: true, remainingMs: MESSAGE_24H_MS, reasonVi: '' };
  }
  const elapsed = Math.max(0, nowMs - createdMs);
  const remainingMs = Math.max(0, MESSAGE_24H_MS - elapsed);
  if (elapsed > MESSAGE_24H_MS) {
    return {
      allowed: false,
      remainingMs: 0,
      reasonVi: 'Đã quá 24 giờ — không thể thu hồi với tất cả (chỉ có thể xóa ở phía bạn).',
    };
  }
  return { allowed: true, remainingMs, reasonVi: '' };
}

/**
 * Formats remaining duration in Vietnamese (e.g. "23g 45p" or "12p").
 */
export function formatRemainingHoursMinutes(remainingMs: number): string {
  const safe = Math.max(0, remainingMs);
  const totalMinutes = Math.ceil(safe / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours <= 0) return `${Math.max(1, mins)}p`;
  if (mins === 0) return `${hours}g`;
  return `${hours}g ${mins}p`;
}

/**
 * Role-specific quick reply templates so students, parents, teachers, and admins
 * can start clear, polite educational conversations in one click.
 */
export function getQuickRepliesForRole(role: UserRole): string[] {
  switch (role) {
    case 'student':
      return [
        'Thầy/Cô giải thích giúp con câu này với ạ!',
        'Con đã hoàn thành bài tập tuần này rồi ạ.',
        'Cho con hỏi lịch thi thử HKICO sắp tới ạ.',
      ];
    case 'parent':
      return [
        'Nhờ thầy/cô cập nhật tình hình học tập tuần này của con ạ.',
        'Con đang gặp khó ở chuyên đề này, thầy/cô tư vấn giúp gia đình nhé.',
        'Cảm ơn thầy/cô đã hỗ trợ con ôn thi HKICO!',
      ];
    case 'teacher':
      return [
        'Con làm bài rất tốt! Hãy ôn kỹ thêm các câu hay nhầm nhé.',
        'Nhắc con hoàn thành bài giao trước hạn để kịp chữa bài nhé.',
        'Gửi phụ huynh cập nhật tiến độ ôn luyện HKICO tuần này của con ạ.',
      ];
    case 'superadmin':
    default:
      return [
        'Ban Quản trị SteamLab TL đã tiếp nhận yêu cầu và đang hỗ trợ ngay ạ.',
        'Tài khoản / khóa học của bạn đã được cập nhật thành công.',
        'Chúc bạn ôn luyện HKICO thật hiệu quả!',
      ];
  }
}

/**
 * Returns the authorized Class Group Chat rooms ("Nhóm lớp") for the current user:
 * - student: ONLY their own enrolled class (`actor.classId`).
 * - teacher: all active classes they own/teach.
 * - superadmin: all active classes.
 * - parent: none (parents communicate 1-to-1 with teachers/admin).
 */
export function buildAuthorizedClassRooms(
  actor: ChatParticipantProfile,
  classes: ClassGroup[],
  allProfiles: ChatParticipantProfile[]
): AuthorizedClassRoom[] {
  if (!actor.uid || actor.role === 'parent') return [];

  const profileMap = new Map(allProfiles.map((p) => [p.uid, p]));
  const matchingClasses = classes.filter((cls) => {
    if (!cls.id || cls.status === 'archived') return false;
    if (actor.role === 'superadmin') return true;
    if (actor.role === 'teacher') {
      return (
        cls.teacherUid === actor.uid ||
        cls.teacherId === actor.uid ||
        cls.createdByUid === actor.uid
      );
    }
    if (actor.role === 'student') {
      return Boolean(actor.classId) && cls.id === actor.classId;
    }
    return false;
  });

  return matchingClasses
    .map((cls) => {
      const teacherUid = cls.teacherUid || cls.teacherId || '';
      const teacherProfile = teacherUid ? profileMap.get(teacherUid) : undefined;
      const teacherName = cls.teacherName || teacherProfile?.fullName || 'Giáo viên chủ nhiệm';
      const studentCount = allProfiles.filter(
        (p) => p.role === 'student' && p.classId === cls.id
      ).length;
      // Count enrolled students (ensure >= 1 if actor is student in this class) + homeroom teacher
      const effectiveStudents =
        actor.role === 'student' && actor.classId === cls.id
          ? Math.max(1, studentCount)
          : studentCount;
      const memberCount = effectiveStudents + (teacherUid ? 1 : 0);

      return {
        id: cls.id,
        classId: cls.id,
        className: cls.className || cls.classCode || 'Nhóm lớp',
        classCode: cls.classCode || '',
        teacherUid,
        teacherName,
        memberCount,
        canModerate:
          actor.role === 'superadmin' ||
          (actor.role === 'teacher' &&
            (cls.teacherUid === actor.uid ||
              cls.teacherId === actor.uid ||
              cls.createdByUid === actor.uid)),
      };
    })
    .sort((a, b) => a.className.localeCompare(b.className, 'vi'));
}

/**
 * Evaluates whether `myUid` can unsend a class group chat message:
 * - Class teacher (`canModerate`) or superadmin: allowed anytime (moderation).
 * - Sender (`msg.senderUid === myUid`): allowed strictly within 24 hours.
 */
export function evaluateClassChatUnsend(
  msg: ClassChatMessageRecord,
  myUid: string,
  myRole: UserRole,
  canModerate: boolean,
  nowMs: number = Date.now()
): { allowed: boolean; remainingMs: number; reasonVi: string } {
  if (msg.unsentForAll) {
    return { allowed: false, remainingMs: 0, reasonVi: 'Tin nhắn này đã được thu hồi.' };
  }
  if (canModerate || myRole === 'superadmin') {
    return { allowed: true, remainingMs: MESSAGE_24H_MS, reasonVi: '' };
  }
  if (msg.senderUid !== myUid) {
    return {
      allowed: false,
      remainingMs: 0,
      reasonVi: 'Bạn chỉ có thể thu hồi tin nhắn do chính mình gửi.',
    };
  }
  const createdMs = Date.parse(msg.createdAt);
  if (!Number.isFinite(createdMs)) {
    return { allowed: true, remainingMs: MESSAGE_24H_MS, reasonVi: '' };
  }
  const elapsed = Math.max(0, nowMs - createdMs);
  const remainingMs = Math.max(0, MESSAGE_24H_MS - elapsed);
  if (elapsed > MESSAGE_24H_MS) {
    return {
      allowed: false,
      remainingMs: 0,
      reasonVi: 'Đã quá 24 giờ — không thể thu hồi tin nhắn trong nhóm lớp.',
    };
  }
  return { allowed: true, remainingMs, reasonVi: '' };
}

export function getRoleMessagingPolicySummary(role: UserRole): string {
  switch (role) {
    case 'student':
      return 'Học sinh chỉ nhắn trực tiếp với Giáo viên chủ nhiệm và trao đổi trong Nhóm lớp của mình.';
    case 'parent':
      return 'Phụ huynh trao đổi trực tiếp với Giáo viên của con, nhắn động viên con và liên hệ Ban Quản trị.';
    case 'teacher':
      return 'Giáo viên trao đổi trong Nhóm lớp phụ trách, nhắn riêng với Học sinh, Phụ huynh lớp mình và đồng nghiệp.';
    case 'superadmin':
      return 'Ban Quản trị hỗ trợ và kết nối trực tiếp với toàn bộ Nhóm lớp, Giáo viên, Phụ huynh và Học sinh.';
  }
}
