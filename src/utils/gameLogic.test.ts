import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortGames,
  findSimilarGames,
  getScoreTier,
  normalizePlatform,
  parseYoutubeViews,
  selectNextCrawlTargets,
} from './gameLogic.ts';
import type { GameRecord } from '../types.ts';

function makeGame(overrides: Partial<GameRecord>): GameRecord {
  return {
    slug: 'sample-game',
    title: 'Sample Game',
    coverUrl: '',
    developer: 'Studio A',
    publisher: 'Publisher A',
    genres: ['Action RPG'],
    description: 'An open world fantasy RPG with deep combat.',
    videoUrl: null,
    videoTitle: null,
    releaseDate: '2026-05-01',
    metacriticUrl: 'https://www.metacritic.com/game/sample-game/',
    platforms: [{ name: 'PlayStation 5', slug: 'playstation-5', shortCode: 'ps5', metascore: 85, userscore: 8.2, criticCount: 20, userCount: 100 }],
    bestMetascore: 85,
    bestUserscore: 8.2,
    criticSummary: { likes: [], dislikes: [], verdict: '', reviewCountAnalyzed: 0, generatedAt: '', source: 'none' },
    userSummary: { likes: [], dislikes: [], verdict: '', reviewCountAnalyzed: 0, generatedAt: '', source: 'none' },
    youtubeLetsPlay: null,
    embedding: null,
    lastProcessedDate: '2026-12-03',
    updatedAt: '2026-12-03T00:00:00Z',
    createdAt: '2026-12-03T00:00:00Z',
    ...overrides,
  };
}

test('normalizePlatform maps major consoles to short codes', () => {
  assert.equal(normalizePlatform('PlayStation 5').shortCode, 'ps5');
  assert.equal(normalizePlatform('Nintendo Switch 2').shortCode, 'ns2');
  assert.equal(normalizePlatform('Xbox Series X').shortCode, 'xsx');
  assert.equal(normalizePlatform('PC').shortCode, 'pc');
});

test('getScoreTier classifies critic and user scores accurately', () => {
  assert.equal(getScoreTier(88, 100), 'favorable');
  assert.equal(getScoreTier(65, 100), 'mixed');
  assert.equal(getScoreTier(42, 100), 'unfavorable');
  assert.equal(getScoreTier(null, 100), 'tbd');
  assert.equal(getScoreTier(8.1, 10), 'favorable');
  assert.equal(getScoreTier(6.0, 10), 'mixed');
});

test('parseYoutubeViews parses formatted view strings', () => {
  assert.equal(parseYoutubeViews('21,196,145 views'), 21196145);
  assert.equal(parseYoutubeViews('1 420 000 просмотров'), 1420000);
  assert.equal(parseYoutubeViews(''), 0);
});

test('filterAndSortGames filters by platform and search and sorts by rating', () => {
  const g1 = makeGame({
    slug: 'alpha',
    title: 'Alpha Quest',
    bestMetascore: 92,
    bestUserscore: 7.5,
    platforms: [{ name: 'PC', slug: 'pc', shortCode: 'pc', metascore: 92, userscore: 7.5, criticCount: 10, userCount: 50 }],
  });
  const g2 = makeGame({
    slug: 'beta',
    title: 'Beta Warriors',
    bestMetascore: 80,
    bestUserscore: 9.1,
    platforms: [{ name: 'PlayStation 5', slug: 'playstation-5', shortCode: 'ps5', metascore: 80, userscore: 9.1, criticCount: 10, userCount: 50 }],
  });

  const byUser = filterAndSortGames([g1, g2], { sortBy: 'userscore_desc' });
  assert.deepEqual(byUser.map((g) => g.slug), ['beta', 'alpha']);

  const pcOnly = filterAndSortGames([g1, g2], { platform: 'pc' });
  assert.deepEqual(pcOnly.map((g) => g.slug), ['alpha']);

  const searched = filterAndSortGames([g1, g2], { search: 'warriors' });
  assert.deepEqual(searched.map((g) => g.slug), ['beta']);
});

test('findSimilarGames ranks matching genres and studios higher', () => {
  const target = makeGame({ slug: 'target', genres: ['Action RPG'], developer: 'FromSoftware' });
  const close = makeGame({ slug: 'close', genres: ['Action RPG'], developer: 'FromSoftware' });
  const far = makeGame({
    slug: 'far',
    genres: ['Racing'],
    developer: 'Other',
    description: 'High speed track simulation with formula cars.',
    platforms: [{ name: 'Nintendo Switch 2', slug: 'nintendo-switch-2', shortCode: 'ns2', metascore: 70, userscore: 6.5, criticCount: 5, userCount: 10 }],
  });

  const sims = findSimilarGames(target, [target, far, close], 2);
  assert.equal(sims.length, 2);
  assert.equal(sims[0].slug, 'close');
  assert.ok(sims[0].similarityScore > sims[1].similarityScore);
});

test('selectNextCrawlTargets starts with New Releases, advances SEE ALL pages, and resets on new day', async () => {
  const nr = Array.from({ length: 20 }, (_, i) => `nr-${i + 1}`);
  const p1 = Array.from({ length: 24 }, (_, i) => (i < 5 ? `nr-${i + 1}` : `browse1-${i + 1}`));
  const p2 = Array.from({ length: 24 }, (_, i) => `browse2-${i + 1}`);

  // Run 1 of day 1 -> takes all 20 from New Releases
  const run1 = await selectNextCrawlTargets({
    todayDate: '2026-12-03',
    storedDate: null,
    newReleasesDone: false,
    nextBrowsePage: 1,
    processedSlugsToday: [],
    newReleasesSlugs: nr,
    fetchBrowsePageSlugs: async (p) => (p === 1 ? p1 : p2),
    batchLimit: 20,
  });
  assert.equal(run1.selectedSlugs.length, 20);
  assert.equal(run1.selectedSlugs[0], 'nr-1');
  assert.equal(run1.nextNewReleasesDone, true);
  assert.equal(run1.nextBrowsePage, 1);

  // Run 2 of same day -> skips nr-1..5 duplicates in p1, pulls 19 from p1 + 1 from p2
  const run2 = await selectNextCrawlTargets({
    todayDate: '2026-12-03',
    storedDate: '2026-12-03',
    newReleasesDone: true,
    nextBrowsePage: 1,
    processedSlugsToday: nr,
    newReleasesSlugs: nr,
    fetchBrowsePageSlugs: async (p) => (p === 1 ? p1 : p2),
    batchLimit: 20,
  });
  assert.equal(run2.selectedSlugs.length, 20);
  assert.equal(run2.selectedSlugs[0], 'browse1-6');
  assert.equal(run2.selectedSlugs[19], 'browse2-1');
  assert.equal(run2.nextBrowsePage, 3);

  // Run 1 of next day -> resets and starts from New Releases again
  const runNextDay = await selectNextCrawlTargets({
    todayDate: '2026-12-04',
    storedDate: '2026-12-03',
    newReleasesDone: true,
    nextBrowsePage: 3,
    processedSlugsToday: nr,
    newReleasesSlugs: nr,
    fetchBrowsePageSlugs: async () => p1,
    batchLimit: 20,
  });
  assert.equal(runNextDay.didResetForNewDay, true);
  assert.equal(runNextDay.selectedSlugs[0], 'nr-1');
  assert.equal(runNextDay.nextBrowsePage, 1);
});
