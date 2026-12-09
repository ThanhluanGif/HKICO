import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPathForAppView,
  normalizePathname,
  resolveAuthorizedViewFromPath,
  VALID_SPA_PATHS,
} from './appRoutes';

test('normalizePathname strips trailing slashes and query parameters', () => {
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname('/admin/'), '/admin');
  assert.equal(normalizePathname('/Practice/?foo=1#bar'), '/practice');
});

test('resolveAuthorizedViewFromPath blocks non-admin on /admin and /teacher', () => {
  const studentAdmin = resolveAuthorizedViewFromPath('/admin', false);
  assert.equal(studentAdmin.tab, 'dashboard');
  assert.equal(studentAdmin.blockedAdminAccess, true);
  assert.equal(studentAdmin.canonicalPath, '/');

  const studentTeacher = resolveAuthorizedViewFromPath('/teacher/', false);
  assert.equal(studentTeacher.tab, 'dashboard');
  assert.equal(studentTeacher.blockedAdminAccess, true);
  assert.equal(studentTeacher.canonicalPath, '/');
});

test('resolveAuthorizedViewFromPath allows admin/teacher and maps student routes', () => {
  const staffAdmin = resolveAuthorizedViewFromPath('/admin', true);
  assert.equal(staffAdmin.tab, 'admin');
  assert.equal(staffAdmin.blockedAdminAccess, false);

  const practice = resolveAuthorizedViewFromPath('/practice', false);
  assert.equal(practice.tab, 'knowledge');
  assert.equal(practice.blockedAdminAccess, false);

  const unknown = resolveAuthorizedViewFromPath('/progress', false);
  assert.equal(unknown.tab, 'dashboard');
  assert.equal(unknown.blockedAdminAccess, false);
});

test('getPathForAppView returns canonical path by view and role', () => {
  assert.equal(getPathForAppView('dashboard', 'student'), '/');
  assert.equal(getPathForAppView('knowledge', 'student'), '/practice');
  assert.equal(getPathForAppView('messages', 'student'), '/messages');
  assert.equal(getPathForAppView('history', 'student'), '/history');
  assert.equal(getPathForAppView('profile', 'student'), '/profile');
  assert.equal(getPathForAppView('admin', 'teacher'), '/teacher');
  assert.equal(getPathForAppView('admin', 'superadmin'), '/admin');
  assert.equal(VALID_SPA_PATHS.has('/exams'), true);
  assert.equal(VALID_SPA_PATHS.has('/messages'), true);
  assert.equal(VALID_SPA_PATHS.has('/home'), true);
  assert.equal(VALID_SPA_PATHS.has('/journey'), true);
  assert.equal(VALID_SPA_PATHS.has('/arena'), true);
  assert.equal(VALID_SPA_PATHS.has('/achievements'), true);
  assert.equal(VALID_SPA_PATHS.has('/teacher/grading'), true);
  assert.equal(VALID_SPA_PATHS.has('/teacher/reports'), true);
  assert.equal(VALID_SPA_PATHS.has('/parent/results'), true);
  assert.equal(VALID_SPA_PATHS.has('/parent/schedule'), true);
  assert.equal(VALID_SPA_PATHS.has('/non-existent-path'), false);
});

test('resolveAuthorizedViewFromPath maps new role-specific paths and guards teacher routes', () => {
  assert.equal(resolveAuthorizedViewFromPath('/home', false).tab, 'home');
  assert.equal(resolveAuthorizedViewFromPath('/journey', false).tab, 'journey');
  assert.equal(resolveAuthorizedViewFromPath('/arena', false).tab, 'arena');
  assert.equal(resolveAuthorizedViewFromPath('/achievements', false).tab, 'achievements');
  assert.equal(resolveAuthorizedViewFromPath('/parent/results', false).tab, 'parent_results');
  assert.equal(resolveAuthorizedViewFromPath('/parent/schedule', false).tab, 'parent_schedule');

  const blockedGrading = resolveAuthorizedViewFromPath('/teacher/grading', false);
  assert.equal(blockedGrading.blockedAdminAccess, true);
  assert.equal(resolveAuthorizedViewFromPath('/teacher/grading', true).tab, 'teacher_grading');
  assert.equal(resolveAuthorizedViewFromPath('/teacher/reports', true).tab, 'teacher_reports');
});
