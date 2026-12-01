import { useSyncExternalStore } from 'react';

/**
 * The few paths the game answers to (F11): `/` the game, `/login` choose who plays, `/logout`
 * sign out (then `/login`). History API only; the host must serve index.html for these paths
 * (vercel.json rewrites; the Vite dev server already does).
 */
export type Route = 'game' | 'login' | 'logout';

const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');
const listeners = new Set<() => void>();

export function routeOf(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '');
  if (path.endsWith('/login')) return 'login';
  if (path.endsWith('/logout')) return 'logout';
  return 'game';
}

const current = (): Route => (typeof location === 'undefined' ? 'game' : routeOf(location.pathname));

export function navigate(route: Route, replace = false): void {
  if (current() === route && !replace) return;
  const path = route === 'game' ? BASE : `${BASE}${route}`;
  history[replace ? 'replaceState' : 'pushState'](null, '', path + location.search);
  listeners.forEach(fn => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => { listeners.delete(fn); window.removeEventListener('popstate', fn); };
}

export const useRoute = (): Route => useSyncExternalStore(subscribe, current, () => 'game');
