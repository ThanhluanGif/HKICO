import test from 'node:test';
import assert from 'node:assert/strict';
import type { UserRole } from '../types/exam';
import { getDefaultTabForRole, getRoleMenuBlueprint } from './roleMenuConfig';

const ALL_ROLES: UserRole[] = ['student', 'teacher', 'parent', 'superadmin'];

test('Every role has concise primary navigation (<= 6 items) and Messages is kept out of primary nav', () => {
  for (const role of ALL_ROLES) {
    const bp = getRoleMenuBlueprint(role);
    assert.ok(
      bp.primaryItems.length >= 2 && bp.primaryItems.length <= 6,
      `${role} primary menu should have 2..6 items, got ${bp.primaryItems.length}`
    );
    assert.equal(
      bp.primaryItems.some((item) => item.id === 'messages'),
      false,
      `${role} should keep Messages as a compact corner button, not a primary menu item`
    );
    assert.equal(
      bp.primaryItems.some((item) => item.id === bp.defaultTab),
      true,
      `${role} defaultTab (${bp.defaultTab}) must exist in primaryItems`
    );
    assert.equal(getDefaultTabForRole(role), bp.defaultTab);
  }
});

test('Student and Parent roles never expose staff/admin tabs in their menus', () => {
  const forbiddenForNonStaff = new Set([
    'admin',
    'teacher_classes',
    'teacher_assignments',
    'teacher_grading',
    'teacher_reports',
  ]);
  for (const role of ['student', 'parent'] as UserRole[]) {
    const bp = getRoleMenuBlueprint(role);
    const allIds = [...bp.primaryItems, ...bp.previewItems].map((i) => i.id);
    for (const id of allIds) {
      assert.equal(
        forbiddenForNonStaff.has(id),
        false,
        `${role} must not see staff tab "${id}"`
      );
    }
    assert.equal(bp.useMobileBottomBar, true);
    assert.ok(bp.mobileBottomItemIds.length >= 4 && bp.mobileBottomItemIds.length <= 5);
  }
});

test('Admin keeps secondary preview items under "Xem như vai trò khác" and Teacher has 5 core workflow tabs + Profile', () => {
  const adminBp = getRoleMenuBlueprint('superadmin');
  assert.deepEqual(
    adminBp.primaryItems.map((i) => i.id),
    ['admin', 'profile']
  );
  assert.deepEqual(
    adminBp.previewItems.map((i) => i.id),
    ['dashboard', 'knowledge']
  );

  const teacherBp = getRoleMenuBlueprint('teacher');
  assert.deepEqual(
    teacherBp.primaryItems.map((i) => i.id),
    ['teacher_classes', 'teacher_assignments', 'dashboard', 'teacher_grading', 'teacher_reports', 'profile']
  );
});
