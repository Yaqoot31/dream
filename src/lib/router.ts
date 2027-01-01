import { useCallback, useEffect, useState } from 'react';
import type { CategoryKey, PlatformMode } from './types';

export type VerticalSlug =
  | 'property'
  | 'vehicles'
  | 'grocery'
  | 'food'
  | 'pharmacy'
  | 'fashion'
  | 'technology'
  | 'equipment'
  | 'education'
  | 'workers'
  | 'logistics'
  | 'travel'
  | 'local-services';

export interface ParsedRoute {
  mode: PlatformMode;
  marketplaceView: 'home' | 'directory' | 'vertical' | 'listing';
  verticalSlug?: VerticalSlug;
  subcategorySlug?: string;
  listingId?: string;
  adminSection?: string;
  pathname: string;
}

export const CATEGORY_TO_VERTICAL: Record<CategoryKey, VerticalSlug> = {
  housing: 'property',
  vehicles: 'vehicles',
  groceries: 'grocery',
  food: 'food',
  medicines: 'pharmacy',
  fashion: 'fashion',
  electronics: 'technology',
  furniture: 'equipment',
  tools: 'equipment',
  education: 'education',
  services: 'local-services',
  hiring: 'workers',
  lifestyle: 'travel',
};

const VALID_VERTICALS = new Set<string>([
  'property',
  'vehicles',
  'grocery',
  'food',
  'pharmacy',
  'fashion',
  'technology',
  'equipment',
  'education',
  'workers',
  'logistics',
  'travel',
  'local-services',
]);

export function parseAppRoute(rawPath: string): ParsedRoute {
  const clean = (rawPath || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);

  if (parts.length === 0) {
    return { mode: 'web', marketplaceView: 'home', pathname: '/' };
  }

  const head = parts[0].toLowerCase();

  if (head === 'marketplace' || head === 'explore') {
    if (parts.length === 1) {
      return { mode: 'web', marketplaceView: 'directory', pathname: '/marketplace' };
    }
    const vSlug = parts[1].toLowerCase();
    if (VALID_VERTICALS.has(vSlug)) {
      if (parts[2] === 'item' && parts[3]) {
        return {
          mode: 'web',
          marketplaceView: 'listing',
          verticalSlug: vSlug as VerticalSlug,
          listingId: decodeURIComponent(parts[3]),
          pathname: `/marketplace/${vSlug}/item/${encodeURIComponent(parts[3])}`,
        };
      }
      if (parts[2]) {
        return {
          mode: 'web',
          marketplaceView: 'vertical',
          verticalSlug: vSlug as VerticalSlug,
          subcategorySlug: parts[2].toLowerCase(),
          pathname: `/marketplace/${vSlug}/${parts[2].toLowerCase()}`,
        };
      }
      return {
        mode: 'web',
        marketplaceView: 'vertical',
        verticalSlug: vSlug as VerticalSlug,
        subcategorySlug: 'all',
        pathname: `/marketplace/${vSlug}`,
      };
    }
    return { mode: 'web', marketplaceView: 'directory', pathname: '/marketplace' };
  }

  if (head === 'deals') return { mode: 'deals', marketplaceView: 'home', pathname: '/deals' };
  if (head === 'tracking' || head === 'ops') return { mode: 'tracking', marketplaceView: 'home', pathname: '/tracking' };
  if (head === 'finance') return { mode: 'finance', marketplaceView: 'home', pathname: '/finance' };
  if (head === 'support') return { mode: 'support', marketplaceView: 'home', pathname: '/support' };
  if (head === 'mobile' || head === 'presentation') return { mode: 'presentation', marketplaceView: 'home', pathname: '/mobile' };
  if (head === 'ios') return { mode: 'ios', marketplaceView: 'home', pathname: '/ios' };
  if (head === 'android') return { mode: 'android', marketplaceView: 'home', pathname: '/android' };
  if (head === 'docs') return { mode: 'docs', marketplaceView: 'home', pathname: '/docs' };
  if (head === 'admin') {
    return {
      mode: 'admin',
      marketplaceView: 'home',
      adminSection: parts[1] || 'overview',
      pathname: parts[1] ? `/admin/${parts[1]}` : '/admin',
    };
  }

  return { mode: 'web', marketplaceView: 'home', pathname: '/' };
}

export function pathForMode(mode: PlatformMode): string {
  switch (mode) {
    case 'web': return '/';
    case 'deals': return '/deals';
    case 'tracking':
    case 'ops': return '/tracking';
    case 'finance': return '/finance';
    case 'support': return '/support';
    case 'presentation': return '/mobile';
    case 'ios': return '/ios';
    case 'android': return '/android';
    case 'admin': return '/admin';
    case 'docs': return '/docs';
    default: return '/';
  }
}

export function useAppRoute() {
  const [route, setRoute] = useState<ParsedRoute>(() => {
    if (typeof window === 'undefined') return parseAppRoute('/');
    return parseAppRoute(window.location.pathname);
  });

  useEffect(() => {
    const onPop = () => {
      setRoute(parseAppRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    if (typeof window === 'undefined') return;
    const normalized = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== normalized) {
      if (opts?.replace) window.history.replaceState({}, '', normalized);
      else window.history.pushState({}, '', normalized);
    }
    setRoute(parseAppRoute(normalized));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
