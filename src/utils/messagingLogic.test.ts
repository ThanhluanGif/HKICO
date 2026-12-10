import test from 'node:test';
import assert from 'node:assert/strict';
import type { ClassGroup } from '../types/exam';
import {
  buildAuthorizedClassRooms,
  buildAuthorizedContacts,
  buildDirectThreadId,
  countUnreadThreads,
  evaluateClassChatUnsend,
  evaluateMessagingPermission,
  evaluateUnsendForEveryone,
  formatMessageDateDivider,
  formatRemainingHoursMinutes,
  isLastMessageSeenByPeer,
  isMessageExpired,
  isMessageVisibleForUser,
  isRolePairAllowed,
  isThreadUnreadForUser,
  MESSAGE_24H_MS,
  type ChatParticipantProfile,
  type ClassChatMessageRecord,
  type DirectMessageRecord,
  type DirectThreadRecord,
} from './messagingLogic';

const admin: ChatParticipantProfile = {
  uid: 'uid-admin',
  fullName: 'Quản trị SteamLab TL',
  role: 'superadmin',
  accountCode: 'ADMIN',
};
const teacherA: ChatParticipantProfile = {
  uid: 'uid-gv-a',
  fullName: 'Cô Lan',
  role: 'teacher',
  accountCode: 'GV-01',
};
const teacherB: ChatParticipantProfile = {
  uid: 'uid-gv-b',
  fullName: 'Thầy Minh',
  role: 'teacher',
  accountCode: 'GV-02',
};
const studentA: ChatParticipantProfile = {
  uid: 'uid-hs-a',
  fullName: 'Bé An',
  role: 'student',
  accountCode: 'HS-101',
  teacherUid: 'uid-gv-a',
  classId: 'cls-a',
};
const studentB: ChatParticipantProfile = {
  uid: 'uid-hs-b',
  fullName: 'Bé Bình',
  role: 'student',
  accountCode: 'HS-202',
  teacherUid: 'uid-gv-b',
  classId: 'cls-b',
};
const parentA: ChatParticipantProfile = {
  uid: 'uid-ph-a',
  fullName: 'Mẹ Bé An',
  role: 'parent',
  accountCode: 'PH-101',
  linkedStudentUid: 'uid-hs-a',
  teacherUid: 'uid-gv-a',
};
const parentB: ChatParticipantProfile = {
  uid: 'uid-ph-b',
  fullName: 'Bố Bé Bình',
  role: 'parent',
  accountCode: 'PH-202',
  linkedStudentUid: 'uid-hs-b',
  teacherUid: 'uid-gv-b',
};

const allProfiles = [admin, teacherA, teacherB, studentA, studentB, parentA, parentB];
const classes: ClassGroup[] = [
  {
    id: 'cls-a',
    className: 'Lớp Blockly A',
    classCode: 'BLK-A',
    subject: 'blockly',
    teacherUid: 'uid-gv-a',
    teacherId: 'uid-gv-a',
    teacherName: 'Cô Lan',
    teacherEmail: 'lan@steamlab.vn',
    schedule: 'T7 9h',
    description: '',
    status: 'active',
    createdByUid: 'uid-gv-a',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'cls-b',
    className: 'Lớp Scratch B',
    classCode: 'SCR-B',
    subject: 'scratch',
    teacherUid: 'uid-gv-b',
    teacherId: 'uid-gv-b',
    teacherName: 'Thầy Minh',
    teacherEmail: 'minh@steamlab.vn',
    schedule: 'CN 9h',
    description: '',
    status: 'active',
    createdByUid: 'uid-gv-b',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

test('buildDirectThreadId is deterministic regardless of participant order', () => {
  assert.equal(buildDirectThreadId('u2', 'u1'), 'dm_u1__u2');
  assert.equal(buildDirectThreadId('u1', 'u2'), 'dm_u1__u2');
  assert.equal(buildDirectThreadId('u1', 'u1'), '');
});

test('isRolePairAllowed enforces child-safety messaging boundaries', () => {
  assert.equal(isRolePairAllowed('student', 'student'), false);
  assert.equal(isRolePairAllowed('parent', 'parent'), false);
  assert.equal(isRolePairAllowed('student', 'teacher'), true);
  assert.equal(isRolePairAllowed('student', 'parent'), true);
  assert.equal(isRolePairAllowed('student', 'superadmin'), true);
  assert.equal(isRolePairAllowed('parent', 'teacher'), true);
  assert.equal(isRolePairAllowed('teacher', 'teacher'), true);
});

test('Student ONLY sees homeroom teacher in DM and ONLY own enrolled class group room', () => {
  const contacts = buildAuthorizedContacts(studentA, allProfiles, classes);
  const uids = contacts.map((c) => c.uid);
  // Strictly homeroom teacher ONLY (no parent, no admin, no other student, no other teacher)
  assert.deepEqual(uids, ['uid-gv-a']);
  assert.match(contacts[0].relationLabel, /Giáo viên chủ nhiệm/);

  assert.equal(
    evaluateMessagingPermission(studentA, studentB, allProfiles, classes).allowed,
    false
  );
  assert.equal(
    evaluateMessagingPermission(studentA, parentA, allProfiles, classes).allowed,
    false
  );
  assert.equal(
    evaluateMessagingPermission(studentA, parentB, allProfiles, classes).allowed,
    false
  );
  assert.equal(
    evaluateMessagingPermission(studentA, teacherB, allProfiles, classes).allowed,
    false
  );
  assert.equal(
    evaluateMessagingPermission(studentA, admin, allProfiles, classes).allowed,
    false
  );

  // Unassigned self-registered student has 0 DM contacts and 0 class rooms until placed in a class
  const trialStudent: ChatParticipantProfile = {
    uid: 'uid-hs-trial',
    fullName: 'HS Tự ĐK',
    role: 'student',
    accountCode: 'HS-NEW',
    createdByUid: 'self_register',
    classId: '',
  };
  assert.deepEqual(buildAuthorizedContacts(trialStudent, allProfiles, classes), []);
  assert.deepEqual(buildAuthorizedClassRooms(trialStudent, classes, allProfiles), []);

  // Enrolled student sees ONLY their own class group room
  const stuRooms = buildAuthorizedClassRooms(studentA, classes, allProfiles);
  assert.equal(stuRooms.length, 1);
  assert.equal(stuRooms[0].classId, 'cls-a');
  assert.equal(stuRooms[0].canModerate, false);

  // Teacher sees only owned class rooms with moderation enabled
  const gvRooms = buildAuthorizedClassRooms(teacherA, classes, allProfiles);
  assert.deepEqual(gvRooms.map((r) => r.classId), ['cls-a']);
  assert.equal(gvRooms[0].canModerate, true);

  // Parent has no class group chat rooms
  assert.deepEqual(buildAuthorizedClassRooms(parentA, classes, allProfiles), []);

  // Admin sees all active class group rooms
  const adminRooms = buildAuthorizedClassRooms(admin, classes, allProfiles);
  assert.deepEqual(adminRooms.map((r) => r.classId), ['cls-a', 'cls-b']);

  // Class chat unsend moderation check
  const baseMs = Date.parse('2026-12-10T00:00:00.000Z');
  const classMsg: ClassChatMessageRecord = {
    id: 'cmsg-1',
    classId: 'cls-a',
    senderUid: 'uid-hs-a',
    senderName: 'Bé An',
    senderRole: 'student',
    text: 'Thầy ơi bài 2 làm thế nào ạ?',
    createdAt: new Date(baseMs).toISOString(),
  };
  assert.equal(
    evaluateClassChatUnsend(classMsg, 'uid-hs-a', 'student', false, baseMs + 3600_000).allowed,
    true
  );
  assert.equal(
    evaluateClassChatUnsend(classMsg, 'uid-hs-a', 'student', false, baseMs + MESSAGE_24H_MS + 1000)
      .allowed,
    false
  );
  assert.equal(
    evaluateClassChatUnsend(classMsg, 'uid-gv-a', 'teacher', true, baseMs + MESSAGE_24H_MS + 1000)
      .allowed,
    true
  );
});

test('Parent only sees linked child, child teacher, and admin', () => {
  const contacts = buildAuthorizedContacts(parentA, allProfiles, classes);
  assert.deepEqual(
    contacts.map((c) => c.uid),
    ['uid-hs-a', 'uid-gv-a', 'uid-admin']
  );
});

test('Teacher sees own students, own students parents, colleague teachers, and admin', () => {
  const contacts = buildAuthorizedContacts(teacherA, allProfiles, classes);
  assert.deepEqual(
    contacts.map((c) => c.uid),
    ['uid-hs-a', 'uid-ph-a', 'uid-gv-b', 'uid-admin']
  );
  // Cannot DM another teacher's student or parent
  assert.equal(
    evaluateMessagingPermission(teacherA, studentB, allProfiles, classes).allowed,
    false
  );
  assert.equal(
    evaluateMessagingPermission(teacherA, parentB, allProfiles, classes).allowed,
    false
  );
});

test('Superadmin can message every role', () => {
  const contacts = buildAuthorizedContacts(admin, allProfiles, classes);
  assert.equal(contacts.length, allProfiles.length - 1);
});

test('Unread thread calculation tracks lastReadAtBy accurately', () => {
  const thread: DirectThreadRecord = {
    id: 'dm_uid-gv-a__uid-hs-a',
    participantUids: ['uid-gv-a', 'uid-hs-a'],
    participantRoles: { 'uid-gv-a': 'teacher', 'uid-hs-a': 'student' },
    participantNames: { 'uid-gv-a': 'Cô Lan', 'uid-hs-a': 'Bé An' },
    participantCodes: { 'uid-gv-a': 'GV-01', 'uid-hs-a': 'HS-101' },
    lastMessageText: 'Chào con!',
    lastMessageSenderUid: 'uid-gv-a',
    lastMessageAt: '2026-12-10T01:00:00.000Z',
    lastReadAtBy: { 'uid-gv-a': '2026-12-10T01:00:00.000Z' },
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T01:00:00.000Z',
  };

  assert.equal(isThreadUnreadForUser(thread, 'uid-gv-a'), false);
  assert.equal(isThreadUnreadForUser(thread, 'uid-hs-a'), true);
  assert.equal(countUnreadThreads([thread], 'uid-hs-a'), 1);

  const readThread: DirectThreadRecord = {
    ...thread,
    lastReadAtBy: {
      'uid-gv-a': '2026-12-10T01:00:00.000Z',
      'uid-hs-a': '2026-12-10T01:05:00.000Z',
    },
  };
  assert.equal(isThreadUnreadForUser(readThread, 'uid-hs-a'), false);
  assert.equal(countUnreadThreads([readThread], 'uid-hs-a'), 0);
  assert.equal(isLastMessageSeenByPeer(readThread, 'uid-gv-a', 'uid-hs-a'), true);
  assert.equal(isLastMessageSeenByPeer(thread, 'uid-gv-a', 'uid-hs-a'), false);

  const now = new Date('2026-12-10T10:00:00Z');
  assert.equal(formatMessageDateDivider('2026-12-10T01:00:00Z', now), 'Hôm nay');
  assert.equal(formatMessageDateDivider('2026-12-09T01:00:00Z', now), 'Hôm qua');
});

test('24h unsend lock, delete-for-me visibility, and 24h disappearing expiry work accurately', () => {
  const baseMs = Date.parse('2026-12-10T00:00:00.000Z');
  const msg: DirectMessageRecord = {
    id: 'msg-1',
    threadId: 'dm_uid-gv-a__uid-hs-a',
    senderUid: 'uid-gv-a',
    senderName: 'Cô Lan',
    senderRole: 'teacher',
    text: 'Nhớ làm bài 1 nhé!',
    createdAt: new Date(baseMs).toISOString(),
    expiresAt: new Date(baseMs + MESSAGE_24H_MS).toISOString(),
  };

  // Within 24h: sender can unsend for everyone; peer cannot
  const within = evaluateUnsendForEveryone(msg, 'uid-gv-a', 'teacher', baseMs + 2 * 3600_000);
  assert.equal(within.allowed, true);
  assert.equal(formatRemainingHoursMinutes(within.remainingMs), '22g');

  const peerAttempt = evaluateUnsendForEveryone(msg, 'uid-hs-a', 'student', baseMs + 3600_000);
  assert.equal(peerAttempt.allowed, false);

  // After 24h: even sender & superadmin CANNOT unsend for everyone
  const after24h = evaluateUnsendForEveryone(msg, 'uid-gv-a', 'teacher', baseMs + MESSAGE_24H_MS + 60_000);
  assert.equal(after24h.allowed, false);
  assert.match(after24h.reasonVi, /24 giờ/);

  // Disappearing expiry check
  assert.equal(isMessageExpired(msg, baseMs + MESSAGE_24H_MS - 1000), false);
  assert.equal(isMessageExpired(msg, baseMs + MESSAGE_24H_MS + 1000), true);
  assert.equal(isMessageVisibleForUser(msg, 'uid-gv-a', baseMs + MESSAGE_24H_MS + 1000), false);

  // Delete for me only hides ONLY for that participant
  const deletedForSelf: DirectMessageRecord = {
    ...msg,
    expiresAt: undefined,
    deletedFor: { 'uid-gv-a': true },
  };
  assert.equal(isMessageVisibleForUser(deletedForSelf, 'uid-gv-a', baseMs + 1000), false);
  assert.equal(isMessageVisibleForUser(deletedForSelf, 'uid-hs-a', baseMs + 1000), true);
});
