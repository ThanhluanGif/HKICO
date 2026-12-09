import type { AppTab } from '../components/TopNav';
import type { UserRole } from '../types/exam';

export type RoutedAppView = AppTab | 'exam' | 'result';

interface RouteMatch {
  tab: AppTab;
  requiresAdmin: boolean;
}

export const VALID_SPA_PATHS = new Set<string>([
  '/',
  '/exams',
  '/practice',
  '/knowledge',
  '/messages',
  '/history',
  '/profile',
  '/admin',
  '/teacher',
  '/login',
  '/register',
  '/v2/styleguide',
]);

const ROUTE_TABLE: Record<string, RouteMatch> = {
  '/': { tab: 'dashboard', requiresAdmin: false },
  '/exams': { tab: 'dashboard', requiresAdmin: false },
  '/practice': { tab: 'knowledge', requiresAdmin: false },
  '/knowledge': { tab: 'knowledge', requiresAdmin: false },
  '/messages': { tab: 'messages', requiresAdmin: false },
  '/history': { tab: 'history', requiresAdmin: false },
  '/profile': { tab: 'profile', requiresAdmin: false },
  '/admin': { tab: 'admin', requiresAdmin: true },
  '/teacher': { tab: 'admin', requiresAdmin: true },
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
    case 'exam':
      return '/exams';
    case 'dashboard':
    default:
      return '/';
  }
}
