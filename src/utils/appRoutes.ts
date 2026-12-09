import type { AppTab } from '../components/TopNav';
import type { UserRole } from '../types/exam';

export type RoutedAppView = AppTab | 'exam' | 'result';

interface RouteMatch {
  tab: AppTab;
  requiresAdmin: boolean;
}

export const VALID_SPA_PATHS = new Set<string>([
  '/',
  '/home',
  '/journey',
  '/arena',
  '/achievements',
  '/exams',
  '/practice',
  '/knowledge',
  '/messages',
  '/history',
  '/profile',
  '/admin',
  '/teacher',
  '/teacher/classes',
  '/teacher/assignments',
  '/teacher/grading',
  '/teacher/reports',
  '/parent/overview',
  '/parent/results',
  '/parent/schedule',
  '/login',
  '/register',
  '/v2/styleguide',
]);

const ROUTE_TABLE: Record<string, RouteMatch> = {
  '/': { tab: 'dashboard', requiresAdmin: false },
  '/home': { tab: 'home', requiresAdmin: false },
  '/journey': { tab: 'journey', requiresAdmin: false },
  '/arena': { tab: 'arena', requiresAdmin: false },
  '/achievements': { tab: 'achievements', requiresAdmin: false },
  '/exams': { tab: 'dashboard', requiresAdmin: false },
  '/practice': { tab: 'knowledge', requiresAdmin: false },
  '/knowledge': { tab: 'knowledge', requiresAdmin: false },
  '/messages': { tab: 'messages', requiresAdmin: false },
  '/history': { tab: 'history', requiresAdmin: false },
  '/profile': { tab: 'profile', requiresAdmin: false },
  '/admin': { tab: 'admin', requiresAdmin: true },
  '/teacher': { tab: 'admin', requiresAdmin: true },
  '/teacher/classes': { tab: 'teacher_classes', requiresAdmin: true },
  '/teacher/assignments': { tab: 'teacher_assignments', requiresAdmin: true },
  '/teacher/grading': { tab: 'teacher_grading', requiresAdmin: true },
  '/teacher/reports': { tab: 'teacher_reports', requiresAdmin: true },
  '/parent/overview': { tab: 'parent_overview', requiresAdmin: false },
  '/parent/results': { tab: 'parent_results', requiresAdmin: false },
  '/parent/schedule': { tab: 'parent_schedule', requiresAdmin: false },
  '/login': { tab: 'dashboard', requiresAdmin: false },
  '/register': { tab: 'dashboard', requiresAdmin: false },
  '/v2/styleguide': { tab: 'dashboard', requiresAdmin: false },
};

export function normalizePathname(rawPathname: string): string {
  const trimmed = String(rawPathname || '/').split('?')[0].split('#')[0].trim();
  if (!trimmed || trimmed === '/') return '/';
  const normalized = trimmed.replace(/\/+$/, '').toLowerCase();
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

export function resolveAuthorizedViewFromPath(
  rawPathname: string,
  canAccessAdmin: boolean
): {
  tab: AppTab;
  blockedAdminAccess: boolean;
  canonicalPath: string;
} {
  const path = normalizePathname(rawPathname);
  const match = ROUTE_TABLE[path];
  if (!match) {
    return {
      tab: 'dashboard',
      blockedAdminAccess: false,
      canonicalPath: '/',
    };
  }
  if (match.requiresAdmin && !canAccessAdmin) {
    return {
      tab: 'dashboard',
      blockedAdminAccess: true,
      canonicalPath: '/',
    };
  }
  return {
    tab: match.tab,
    blockedAdminAccess: false,
    canonicalPath: path,
  };
}

export function getPathForAppView(
  view: RoutedAppView,
  role?: UserRole | null
): string {
  switch (view) {
    case 'home':
      return '/home';
    case 'journey':
      return '/journey';
    case 'arena':
      return '/arena';
    case 'achievements':
      return '/achievements';
    case 'knowledge':
      return '/practice';
    case 'messages':
      return '/messages';
    case 'history':
    case 'result':
      return '/history';
    case 'profile':
      return '/profile';
    case 'admin':
      return role === 'teacher' ? '/teacher' : '/admin';
    case 'teacher_classes':
      return '/teacher/classes';
    case 'teacher_assignments':
      return '/teacher/assignments';
    case 'teacher_grading':
      return '/teacher/grading';
    case 'teacher_reports':
      return '/teacher/reports';
    case 'parent_overview':
      return '/parent/overview';
    case 'parent_results':
      return '/parent/results';
    case 'parent_schedule':
      return '/parent/schedule';
    case 'exam':
      return '/exams';
    case 'dashboard':
    default:
      return role === 'teacher' || role === 'superadmin' ? '/exams' : '/';
  }
}
