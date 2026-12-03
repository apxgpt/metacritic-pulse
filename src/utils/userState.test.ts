import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USER_UI_STATE,
  loadUserUiState,
  recordVisitedSlug,
  sanitizeUserUiState,
  saveUserUiState,
  USER_STATE_STORAGE_KEY,
} from './userState.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('loadUserUiState returns defaults on empty or malformed storage', () => {
  const empty = createMemoryStorage();
  assert.deepEqual(loadUserUiState(empty), DEFAULT_USER_UI_STATE);

  empty.setItem(USER_STATE_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(loadUserUiState(empty), DEFAULT_USER_UI_STATE);
});

test('sanitizeUserUiState rejects invalid field values and preserves valid ones', () => {
  const sanitized = sanitizeUserUiState({
    locale: 'en',
    activeTab: 'monitor',
    search: 'elden',
    platformFilter: 'PS5',
    sortBy: 'userscore_desc',
    selectedSlug: 'elden-ring',
    batchSize: 5,
    scrollY: 420.7,
    recentSlugs: ['elden-ring', '', 'hades-ii'],
  });

  assert.equal(sanitized.locale, 'en');
  assert.equal(sanitized.activeTab, 'monitor');
  assert.equal(sanitized.search, 'elden');
  assert.equal(sanitized.platformFilter, 'ps5');
  assert.equal(sanitized.sortBy, 'userscore_desc');
  assert.equal(sanitized.selectedSlug, 'elden-ring');
  assert.equal(sanitized.batchSize, 5);
  assert.equal(sanitized.scrollY, 421);
  assert.deepEqual(sanitized.recentSlugs, ['elden-ring', 'hades-ii']);

  const invalid = sanitizeUserUiState({
    locale: 'fr',
    activeTab: 'unknown',
    sortBy: 'hacked',
    batchSize: 999,
    scrollY: -50,
  });
  assert.equal(invalid.locale, 'ru');
  assert.equal(invalid.activeTab, 'catalog');
  assert.equal(invalid.sortBy, 'metascore_desc');
  assert.equal(invalid.batchSize, 20);
  assert.equal(invalid.scrollY, 0);
});

test('saveUserUiState merges partial updates across calls', () => {
  const storage = createMemoryStorage();
  saveUserUiState({ locale: 'en', search: 'zelda', platformFilter: 'ns2' }, storage);
  saveUserUiState({ sortBy: 'title_asc', selectedSlug: 'hades-ii' }, storage);

  const loaded = loadUserUiState(storage);
  assert.equal(loaded.locale, 'en');
  assert.equal(loaded.search, 'zelda');
  assert.equal(loaded.platformFilter, 'ns2');
  assert.equal(loaded.sortBy, 'title_asc');
  assert.equal(loaded.selectedSlug, 'hades-ii');
});

test('recordVisitedSlug deduplicates and caps history at 10 items', () => {
  let list: string[] = [];
  for (let i = 1; i <= 12; i++) {
    list = recordVisitedSlug(list, `game-${i}`);
  }
  assert.equal(list.length, 10);
  assert.equal(list[0], 'game-12');

  list = recordVisitedSlug(list, 'game-5');
  assert.equal(list[0], 'game-5');
  assert.equal(list.length, 10);
});
