import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const RULES_SRC = fs.readFileSync(RULES_PATH, 'utf8');

test('firestore.rules supports multi-child parent lookup via linkedStudentUids without extra reads', () => {
  assert.match(RULES_SRC, /function userHasLinkedStudent\(ud,\s*studentUid\)/);
  assert.match(RULES_SRC, /'linkedStudentUids' in ud/);
  assert.match(RULES_SRC, /ud\.linkedStudentUids is list/);
  assert.match(RULES_SRC, /studentUid in ud\.linkedStudentUids/);
});

test('firestore.rules validates self-updated virtualWallet and parentReminderPref with strict hasOnly bounds', () => {
  assert.match(RULES_SRC, /function isValidVirtualWallet\(w\)/);
  assert.match(
    RULES_SRC,
    /w\.keys\(\)\.hasOnly\(\[\s*'ownedIds',\s*'equippedTitleId',\s*'equippedFrameId',\s*'spentXu',\s*'claimedQuestDates'\s*\]\)/
  );
  assert.match(RULES_SRC, /w\.ownedIds\.size\(\)\s*<=\s*30/);
  assert.match(RULES_SRC, /w\.spentXu\s*>=\s*0[\s\S]{0,40}w\.spentXu\s*<=\s*100000/);

  assert.match(RULES_SRC, /function isValidParentReminderPref\(pref\)/);
  assert.match(
    RULES_SRC,
    /pref\.keys\(\)\.hasOnly\(\[\s*'dailyStudyTime',\s*'notifyOnMissedDay',\s*'notifyBeforeDueExam'\s*\]\)/
  );
  assert.match(RULES_SRC, /isValidSelfVirtualWalletUpdate\(\)/);
  assert.match(RULES_SRC, /isValidSelfParentReminderPrefUpdate\(\)/);
});

test('firestore.rules users/{uid} self-update block never exposes privileged fields', () => {
  const usersUpdateMatch = RULES_SRC.match(
    /match \/users\/\{uid\}[\s\S]*?allow update:[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/
  );
  assert.ok(usersUpdateMatch, 'Could not locate users/{uid} self-update affectedKeys allowlist');
  const allowList = usersUpdateMatch[1];
  const forbiddenSelfFields = [
    "'role'",
    "'status'",
    "'accountCode'",
    "'studentCode'",
    "'linkedStudentUid'",
    "'linkedStudentUids'",
    "'allowedSubjects'",
    "'classId'",
    "'teacherUid'",
  ];
  for (const field of forbiddenSelfFields) {
    assert.equal(
      allowList.includes(field),
      false,
      `Privileged field ${field} must NOT be self-writable in users/{uid} allow update`
    );
  }
});

test('firestore.rules direct_threads messaging rules preserve 24h retract window & per-user delete', () => {
  assert.match(RULES_SRC, /duration\.value\(24,\s*'h'\)/);
  assert.match(RULES_SRC, /'deletedFor'/);
  assert.match(RULES_SRC, /'unsentForAll'/);
  assert.match(RULES_SRC, /'disappearingMode'/);
});

test('firestore.rules secures coding_lab_submissions and attempt_reviews collections', () => {
  assert.match(RULES_SRC, /match \/coding_lab_submissions\/\{subId\}/);
  assert.match(RULES_SRC, /codeSnapshot\.size\(\)\s*<=\s*12000/);
  assert.match(RULES_SRC, /match \/attempt_reviews\/\{reviewId\}/);
  assert.match(RULES_SRC, /targetType in \['exam',\s*'code_lab'\]/);
});
