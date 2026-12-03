import type { SortOption, UiLocale } from '../types.ts';

export type ActiveTab = 'catalog' | 'monitor';

export interface UserUiState {
  locale: UiLocale;
  activeTab: ActiveTab;
  search: string;
  platformFilter: string;
  sortBy: SortOption;
  selectedSlug: string | null;
  batchSize: number;
  scrollY: number;
  recentSlugs: string[];
}

export const USER_STATE_STORAGE_KEY = 'metacritic_pulse_user_state_v1';

const VALID_SORT_OPTIONS: ReadonlySet<SortOption> = new Set([
  'metascore_desc',
  'userscore_desc',
  'release_desc',
  'updated_desc',
  'title_asc',
]);

export const DEFAULT_USER_UI_STATE: UserUiState = {
  locale: 'ru',
  activeTab: 'catalog',
  search: '',
  platformFilter: 'all',
  sortBy: 'metascore_desc',
  selectedSlug: null,
  batchSize: 20,
  scrollY: 0,
  recentSlugs: [],
};

export function sanitizeUserUiState(raw: unknown): UserUiState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_USER_UI_STATE };
  }
  const obj = raw as Record<string, unknown>;

  const locale: UiLocale = obj.locale === 'en' ? 'en' : 'ru';
  const activeTab: ActiveTab = obj.activeTab === 'monitor' ? 'monitor' : 'catalog';
  const search = typeof obj.search === 'string' ? obj.search.slice(0, 120) : '';
  const platformFilter =
    typeof obj.platformFilter === 'string' && obj.platformFilter.trim().length > 0
      ? obj.platformFilter.trim().toLowerCase()
      : 'all';
  const sortBy: SortOption =
    typeof obj.sortBy === 'string' && VALID_SORT_OPTIONS.has(obj.sortBy as SortOption)
      ? (obj.sortBy as SortOption)
      : 'metascore_desc';
  const selectedSlug =
    typeof obj.selectedSlug === 'string' && obj.selectedSlug.trim().length > 0
      ? obj.selectedSlug.trim()
      : null;
  const batchSize = obj.batchSize === 5 || obj.batchSize === 20 ? obj.batchSize : 20;
  const scrollY =
    typeof obj.scrollY === 'number' && Number.isFinite(obj.scrollY) && obj.scrollY >= 0
      ? Math.round(obj.scrollY)
      : 0;
  const recentSlugs = Array.isArray(obj.recentSlugs)
    ? obj.recentSlugs
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 10)
    : [];

  return {
    locale,
    activeTab,
    search,
    platformFilter,
    sortBy,
    selectedSlug,
    batchSize,
    scrollY,
    recentSlugs,
  };
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadUserUiState(storage?: Pick<Storage, 'getItem'> | null): UserUiState {
  const store = storage === undefined ? getSafeStorage() : storage;
  if (!store) return { ...DEFAULT_USER_UI_STATE };
  try {
    const raw = store.getItem(USER_STATE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_UI_STATE };
    return sanitizeUserUiState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_USER_UI_STATE };
  }
}

export function saveUserUiState(
  patch: Partial<UserUiState>,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): UserUiState {
  const store = storage === undefined ? getSafeStorage() : storage;
  const current = loadUserUiState(store);
  const next = sanitizeUserUiState({ ...current, ...patch });
  if (store) {
    try {
      store.setItem(USER_STATE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / private mode storage errors
    }
  }
  return next;
}

export function recordVisitedSlug(current: string[], slug: string): string[] {
  const clean = slug.trim();
  if (!clean) return current;
  return [clean, ...current.filter((s) => s !== clean)].slice(0, 10);
}
