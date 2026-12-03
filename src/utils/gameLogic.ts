import type { GameRecord, SimilarGameRef, SortOption } from '../types.ts';

const PLATFORM_CODE_MAP: Record<string, { shortCode: string; label: string }> = {
  'playstation-5': { shortCode: 'ps5', label: 'PS5' },
  'playstation 5': { shortCode: 'ps5', label: 'PS5' },
  'ps5': { shortCode: 'ps5', label: 'PS5' },
  'playstation-4': { shortCode: 'ps4', label: 'PS4' },
  'playstation 4': { shortCode: 'ps4', label: 'PS4' },
  'ps4': { shortCode: 'ps4', label: 'PS4' },
  'nintendo-switch-2': { shortCode: 'ns2', label: 'NS2' },
  'nintendo switch 2': { shortCode: 'ns2', label: 'NS2' },
  'ns2': { shortCode: 'ns2', label: 'NS2' },
  'nintendo-switch': { shortCode: 'switch', label: 'Switch' },
  'nintendo switch': { shortCode: 'switch', label: 'Switch' },
  'switch': { shortCode: 'switch', label: 'Switch' },
  'xbox-series-x': { shortCode: 'xsx', label: 'Xbox Series X' },
  'xbox series x': { shortCode: 'xsx', label: 'Xbox Series X' },
  'xbox series x/s': { shortCode: 'xsx', label: 'Xbox Series X' },
  'xsx': { shortCode: 'xsx', label: 'Xbox Series X' },
  'xbox-one': { shortCode: 'xone', label: 'Xbox One' },
  'xbox one': { shortCode: 'xone', label: 'Xbox One' },
  'pc': { shortCode: 'pc', label: 'PC' },
  'ios-iphoneipad': { shortCode: 'ios', label: 'iOS' },
  'ios': { shortCode: 'ios', label: 'iOS' },
  'meta-quest': { shortCode: 'quest', label: 'Meta Quest' },
};

export function normalizePlatform(nameOrSlug: string): { shortCode: string; label: string; slug: string } {
  const cleaned = nameOrSlug.trim().toLowerCase();
  const matched = PLATFORM_CODE_MAP[cleaned];
  if (matched) {
    return {
      shortCode: matched.shortCode,
      label: matched.label,
      slug: cleaned.replace(/\s+/g, '-'),
    };
  }
  const slug = cleaned.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const shortCode = slug.slice(0, 8) || 'other';
  return {
    shortCode,
    label: nameOrSlug.trim() || 'Other',
    slug,
  };
}

export function getScoreTier(score: number | null | undefined, scale: 100 | 10 = 100): 'favorable' | 'mixed' | 'unfavorable' | 'tbd' {
  if (score === null || score === undefined || Number.isNaN(score) || score <= 0) {
    return 'tbd';
  }
  const normalized = scale === 10 ? score * 10 : score;
  if (normalized >= 75) return 'favorable';
  if (normalized >= 50) return 'mixed';
  return 'unfavorable';
}

export function parseYoutubeViews(viewText: string | undefined | null): number {
  if (!viewText) return 0;
  const digits = viewText.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function computeCosineSimilarity(a: number[] | null | undefined, b: number[] | null | undefined): number {
  if (!a || !b || a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9а-яё\s]/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

export function computeFallbackSimilarity(gameA: GameRecord, gameB: GameRecord): number {
  let score = 0;

  // Genre overlap (weight 0.45)
  const genresA = new Set(gameA.genres.map((g) => g.toLowerCase()));
  const genresB = new Set(gameB.genres.map((g) => g.toLowerCase()));
  if (genresA.size > 0 && genresB.size > 0) {
    let overlap = 0;
    for (const g of genresA) {
      if (genresB.has(g)) overlap++;
    }
    const union = new Set([...genresA, ...genresB]).size;
    score += 0.45 * (overlap / union);
  }

  // Platform overlap (weight 0.20)
  const platA = new Set(gameA.platforms.map((p) => p.shortCode));
  const platB = new Set(gameB.platforms.map((p) => p.shortCode));
  if (platA.size > 0 && platB.size > 0) {
    let overlap = 0;
    for (const p of platA) {
      if (platB.has(p)) overlap++;
    }
    const union = new Set([...platA, ...platB]).size;
    score += 0.2 * (overlap / union);
  }

  // Same developer / publisher (weight 0.15)
  if (gameA.developer && gameB.developer && gameA.developer.toLowerCase() === gameB.developer.toLowerCase()) {
    score += 0.12;
  }
  if (gameA.publisher && gameB.publisher && gameA.publisher.toLowerCase() === gameB.publisher.toLowerCase()) {
    score += 0.03;
  }

  // Description + title keyword Jaccard (weight 0.20)
  const tokensA = tokenize(`${gameA.title} ${gameA.description}`);
  const tokensB = tokenize(`${gameB.title} ${gameB.description}`);
  if (tokensA.size > 0 && tokensB.size > 0) {
    let overlap = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) overlap++;
    }
    const union = new Set([...tokensA, ...tokensB]).size;
    score += 0.2 * (overlap / union);
  }

  return Math.min(1, Number(score.toFixed(4)));
}

export function findSimilarGames(target: GameRecord, allGames: GameRecord[], limit = 4): SimilarGameRef[] {
  const candidates = allGames.filter((g) => g.slug !== target.slug);
  const scored = candidates.map((candidate) => {
    const embSim = computeCosineSimilarity(target.embedding, candidate.embedding);
    const metaSim = computeFallbackSimilarity(target, candidate);
    const combined = embSim > 0 ? 0.7 * embSim + 0.3 * metaSim : metaSim;
    return {
      slug: candidate.slug,
      title: candidate.title,
      coverUrl: candidate.coverUrl,
      developer: candidate.developer,
      bestMetascore: candidate.bestMetascore,
      bestUserscore: candidate.bestUserscore,
      similarityScore: Number(combined.toFixed(3)),
      platforms: candidate.platforms.map((p) => p.shortCode),
    };
  });

  scored.sort((a, b) => b.similarityScore - a.similarityScore);
  return scored.slice(0, limit);
}

export function filterAndSortGames(
  games: GameRecord[],
  options: { search?: string; platform?: string; sortBy?: SortOption }
): GameRecord[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const platformFilter = (options.platform ?? 'all').trim().toLowerCase();
  const sortBy = options.sortBy ?? 'metascore_desc';

  const filtered = games.filter((game) => {
    if (query) {
      const hay = `${game.title} ${game.developer} ${game.genres.join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (platformFilter && platformFilter !== 'all') {
      const hasPlat = game.platforms.some(
        (p) => p.shortCode.toLowerCase() === platformFilter || p.slug.toLowerCase() === platformFilter
      );
      if (!hasPlat) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sortBy) {
      case 'metascore_desc': {
        const diff = (b.bestMetascore ?? -1) - (a.bestMetascore ?? -1);
        if (diff !== 0) return diff;
        return (b.bestUserscore ?? -1) - (a.bestUserscore ?? -1);
      }
      case 'userscore_desc': {
        const diff = (b.bestUserscore ?? -1) - (a.bestUserscore ?? -1);
        if (diff !== 0) return diff;
        return (b.bestMetascore ?? -1) - (a.bestMetascore ?? -1);
      }
      case 'release_desc':
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      case 'updated_desc':
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      case 'title_asc':
        return a.title.localeCompare(b.title);
      default:
        return 0;
    }
  });

  return sorted;
}

export interface DailyCrawlPlanInput {
  todayDate: string;
  storedDate: string | null;
  newReleasesDone: boolean;
  nextBrowsePage: number;
  processedSlugsToday: string[];
  newReleasesSlugs: string[];
  fetchBrowsePageSlugs: (page: number) => Promise<string[]>;
  batchLimit?: number;
}

export interface DailyCrawlPlanResult {
  crawlDate: string;
  sourceLabel: string;
  selectedSlugs: string[];
  nextNewReleasesDone: boolean;
  nextBrowsePage: number;
  didResetForNewDay: boolean;
}

/**
 * Pure daily crawl selector:
 * - Resets when todayDate !== storedDate.
 * - First run of the day takes up to batchLimit (20) unprocessed games from New Releases.
 * - Subsequent runs of the day iterate through SEE ALL New pages (page 1, 2, ...),
 *   skipping games already processed today until batchLimit (20) new slugs are collected.
 */
export async function selectNextCrawlTargets(input: DailyCrawlPlanInput): Promise<DailyCrawlPlanResult> {
  const limit = input.batchLimit ?? 20;
  const isNewDay = input.storedDate !== input.todayDate;
  const alreadyToday = new Set(isNewDay ? [] : input.processedSlugsToday);
  let newReleasesDone = isNewDay ? false : input.newReleasesDone;
  let browsePage = isNewDay ? 1 : Math.max(1, input.nextBrowsePage);

  const selected: string[] = [];
  const seenInBatch = new Set<string>();
  const sources: string[] = [];

  if (!newReleasesDone) {
    sources.push('Games · New Releases');
    for (const slug of input.newReleasesSlugs) {
      if (!alreadyToday.has(slug) && !seenInBatch.has(slug)) {
        selected.push(slug);
        seenInBatch.add(slug);
        if (selected.length >= limit) break;
      }
    }
    newReleasesDone = true;
  }

  let pagesChecked = 0;
  let consecutiveEmpty = 0;
  const maxPagesToScan = 15;
  while (selected.length < limit && pagesChecked < maxPagesToScan) {
    const pageSlugs = await input.fetchBrowsePageSlugs(browsePage);
    sources.push(`SEE ALL New · стр. ${browsePage}`);
    if (pageSlugs.length === 0) {
      consecutiveEmpty += 1;
      browsePage += 1;
      pagesChecked += 1;
      if (consecutiveEmpty >= 2) break;
      continue;
    }
    consecutiveEmpty = 0;
    for (const slug of pageSlugs) {
      if (!alreadyToday.has(slug) && !seenInBatch.has(slug)) {
        selected.push(slug);
        seenInBatch.add(slug);
        if (selected.length >= limit) break;
      }
    }
    browsePage += 1;
    pagesChecked += 1;
  }

  return {
    crawlDate: input.todayDate,
    sourceLabel: sources.join(' → ') || 'SEE ALL New',
    selectedSlugs: selected.slice(0, limit),
    nextNewReleasesDone: newReleasesDone,
    nextBrowsePage: browsePage,
    didResetForNewDay: isNewDay,
  };
}
