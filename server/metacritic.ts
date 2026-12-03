import * as cheerio from 'cheerio';
import { normalizePlatform } from '../src/utils/gameLogic.ts';
import type { PlatformScore } from '../src/types.ts';
import { normalizeExternalImageUrl } from './imageProxy.ts';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

export interface ScrapedReviewItem {
  quote: string;
  score: number | null;
  author: string;
  platform: string;
}

export interface ScrapedGameRaw {
  slug: string;
  title: string;
  coverUrl: string;
  developer: string;
  publisher: string;
  genres: string[];
  description: string;
  videoUrl: string | null;
  videoTitle: string | null;
  releaseDate: string;
  metacriticUrl: string;
  platforms: PlatformScore[];
  bestMetascore: number | null;
  bestUserscore: number | null;
}

function resolveNuxt(data: unknown[], idx: unknown = 0, seen = new Map<number, unknown>()): unknown {
  if (typeof idx !== 'number') return idx;
  if (seen.has(idx)) return seen.get(idx);
  const val = data[idx];
  if (val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) {
    if (
      typeof val[0] === 'string' &&
      ['Reactive', 'ShallowReactive', 'Ref', 'ShallowRef', 'Set'].includes(val[0])
    ) {
      const resolved = resolveNuxt(data, val[1], seen);
      seen.set(idx, resolved);
      return resolved;
    }
    const out: unknown[] = [];
    seen.set(idx, out);
    for (const item of val) {
      out.push(resolveNuxt(data, item, seen));
    }
    return out;
  }
  const out: Record<string, unknown> = {};
  seen.set(idx, out);
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    out[k] = resolveNuxt(data, v, seen);
  }
  return out;
}

export function extractNuxtPayload(html: string): Record<string, any> | null {
  const match = html.match(/<script type="application\/json"[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match?.[1]) return null;
  try {
    const rawArray = JSON.parse(match[1]) as unknown[];
    const resolved = resolveNuxt(rawArray, 0);
    return resolved && typeof resolved === 'object' ? (resolved as Record<string, any>) : null;
  } catch {
    return null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

async function fetchHtml(url: string, timeoutMs = 18000, maxRetries = 2): Promise<string> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: controller.signal,
      });
      if (!res.ok) {
        if (attempt < maxRetries && isRetryableStatus(res.status)) {
          const retryAfterSec = Number.parseInt(res.headers.get('retry-after') || '', 10);
          const delayMs =
            Number.isFinite(retryAfterSec) && retryAfterSec > 0
              ? Math.min(retryAfterSec * 1000, 6000)
              : 600 * (attempt + 1) + Math.floor(Math.random() * 400);
          await sleep(delayMs);
          continue;
        }
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.text();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await sleep(600 * (attempt + 1) + Math.floor(Math.random() * 400));
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Failed to fetch ${url}`);
}

function buildCoverImageUrl(item: any, ldJson: any, $: cheerio.CheerioAPI): string {
  const candidates: string[] = [];

  if (typeof ldJson?.image === 'string') {
    candidates.push(ldJson.image);
  } else if (ldJson?.image && typeof ldJson.image === 'object') {
    if (typeof ldJson.image.url === 'string') candidates.push(ldJson.image.url);
    if (Array.isArray(ldJson.image)) {
      for (const entry of ldJson.image) {
        if (typeof entry === 'string') candidates.push(entry);
        else if (typeof entry?.url === 'string') candidates.push(entry.url);
      }
    }
  }

  const img = Array.isArray(item?.images) ? item.images[0] : item?.image;
  if (typeof img?.imageUrl === 'string') {
    candidates.push(img.imageUrl);
  }
  if (img?.bucketPath && img?.provider) {
    candidates.push(
      `https://www.metacritic.com/a/img/catalog/provider/${img.provider}/${String(img.bucketPath).replace(/^\/provider\/\d+\//, '')}`
    );
  }

  if (Array.isArray(ldJson?.screenshot) && ldJson.screenshot[0]?.contentUrl) {
    candidates.push(String(ldJson.screenshot[0].contentUrl));
  }

  const ogImage = $('meta[property="og:image"]').attr('content');
  if (ogImage) candidates.push(ogImage);

  const twitterImage = $('meta[name="twitter:image"]').attr('content');
  if (twitterImage) candidates.push(twitterImage);

  for (const raw of candidates) {
    const normalized = normalizeExternalImageUrl(raw);
    if (normalized) return normalized;
  }

  return '';
}

function tokenizeTitle(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9а-яё\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function titlesMatchReasonably(targetTitle: string, candidateTitle: string): boolean {
  const targetTokens = tokenizeTitle(targetTitle);
  const candidateTokens = new Set(tokenizeTitle(candidateTitle));
  if (targetTokens.length === 0 || candidateTokens.size === 0) return false;
  let matches = 0;
  for (const tok of targetTokens) {
    if (candidateTokens.has(tok)) matches++;
  }
  return matches / targetTokens.length >= 0.6;
}

export async function findSteamFallbackCover(title: string): Promise<string> {
  const stripped = title.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const queries = stripped && stripped !== title ? [title, stripped] : [title];

  for (const query of queries) {
    try {
      const searchRes = await fetch(
        `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=US`,
        {
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(6000),
        }
      );
      if (!searchRes.ok) continue;
      const data = (await searchRes.json()) as {
        items?: Array<{ id?: number; name?: string; tiny_image?: string }>;
      };
      const items = Array.isArray(data?.items) ? data.items : [];
      const matched = items.find((it) => it?.id && it?.name && titlesMatchReasonably(title, it.name));
      if (!matched?.id) continue;

      try {
        const detailRes = await fetch(
          `https://store.steampowered.com/api/appdetails?appids=${matched.id}&filters=basic`,
          {
            headers: { 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(5000),
          }
        );
        if (detailRes.ok) {
          const detailJson = (await detailRes.json()) as Record<
            string,
            { success?: boolean; data?: { header_image?: string; capsule_image?: string } }
          >;
          const headerUrl = normalizeExternalImageUrl(detailJson?.[String(matched.id)]?.data?.header_image);
          if (headerUrl) return headerUrl;
          const capsuleUrl = normalizeExternalImageUrl(detailJson?.[String(matched.id)]?.data?.capsule_image);
          if (capsuleUrl) return capsuleUrl;
        }
      } catch {
        // fallback to tiny_image below
      }

      const tiny = normalizeExternalImageUrl(matched.tiny_image);
      if (tiny) return tiny;
    } catch {
      // ignore transient Steam search error
    }
  }

  return '';
}

export async function fetchNewReleasesSlugs(): Promise<string[]> {
  const html = await fetchHtml('https://www.metacritic.com/game/');
  const payload = extractNuxtPayload(html);
  const slugs: string[] = [];

  if (payload?.data) {
    const pageKey = Object.keys(payload.data).find((k) => k.startsWith('loadPage:'));
    const comps = pageKey ? payload.data[pageKey]?.components : null;
    if (Array.isArray(comps)) {
      const nrComp = comps.find(
        (c: any) =>
          c?.meta?.componentName === 'new-releases-carousel' ||
          String(c?.data?.title || '').toLowerCase().includes('new releases')
      );
      if (Array.isArray(nrComp?.data?.items)) {
        for (const item of nrComp.data.items) {
          if (item?.slug) slugs.push(String(item.slug));
        }
      }
    }
  }

  if (slugs.length > 0) return [...new Set(slugs)];

  // HTML fallback inside New Releases section
  const idx = html.indexOf('New Releases');
  const slice = idx !== -1 ? html.slice(idx, idx + 45000) : html;
  const matches = [...slice.matchAll(/href="\/game\/([a-z0-9-]+)\/"/g)].map((m) => m[1]);
  return [...new Set(matches)].slice(0, 20);
}

export async function fetchBrowseNewSlugs(page: number): Promise<string[]> {
  const url = `https://www.metacritic.com/browse/game/all/all/all-time/new/?page=${page}`;
  const html = await fetchHtml(url);
  const payload = extractNuxtPayload(html);
  const slugs: string[] = [];

  if (payload?.data) {
    const browseKey = Object.keys(payload.data).find((k) => k.startsWith('browse-game-'));
    const items = browseKey ? payload.data[browseKey]?.items : null;
    if (Array.isArray(items)) {
      for (const item of items) {
        if (item?.slug) slugs.push(String(item.slug));
      }
    }
  }

  if (slugs.length > 0) return [...new Set(slugs)];

  // HTML fallback after header
  const $ = cheerio.load(html);
  $('main a[href^="/game/"], .c-finderProductCard a[href^="/game/"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const m = href.match(/^\/game\/([a-z0-9-]+)\//);
    if (m?.[1]) slugs.push(m[1]);
  });

  return [...new Set(slugs)];
}

async function fetchPlatformUserScore(
  slug: string,
  platformSlug: string
): Promise<{ userscore: number | null; userCount: number }> {
  try {
    const html = await fetchHtml(`https://www.metacritic.com/game/${slug}/?platform=${platformSlug}`, 10000);
    const payload = extractNuxtPayload(html);
    if (!payload?.data) return { userscore: null, userCount: 0 };
    const gameKey = Object.keys(payload.data).find((k) => k.startsWith('loadPage:games:'));
    const comps = gameKey ? payload.data[gameKey]?.components : null;
    if (!Array.isArray(comps)) return { userscore: null, userCount: 0 };
    const usComp = comps.find((c: any) => c?.meta?.componentName === 'user-score-summary');
    const item = usComp?.data?.item;
    if (!item || typeof item.score !== 'number' || item.reviewCount === 0) {
      return { userscore: null, userCount: Number(item?.reviewCount ?? 0) };
    }
    return {
      userscore: item.score > 0 ? Number(item.score.toFixed(1)) : null,
      userCount: Number(item.reviewCount ?? 0),
    };
  } catch {
    return { userscore: null, userCount: 0 };
  }
}

export async function fetchGameDetails(slug: string): Promise<ScrapedGameRaw> {
  const url = `https://www.metacritic.com/game/${slug}/`;
  const html = await fetchHtml(url);
  const payload = extractNuxtPayload(html);

  let ldJson: any = null;
  const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  if (ldMatch?.[1]) {
    try {
      ldJson = JSON.parse(ldMatch[1]);
    } catch {
      ldJson = null;
    }
  }

  let productItem: any = null;
  let leadUserSummary: any = null;

  if (payload?.data) {
    const gameKey = Object.keys(payload.data).find((k) => k.startsWith('loadPage:games:'));
    const comps = gameKey ? payload.data[gameKey]?.components : null;
    if (Array.isArray(comps)) {
      const prodComp = comps.find((c: any) => c?.data?.item?.title);
      productItem = prodComp?.data?.item ?? null;
      const usComp = comps.find((c: any) => c?.meta?.componentName === 'user-score-summary');
      leadUserSummary = usComp?.data?.item ?? null;
    }
  }

  const $ = cheerio.load(html);
  const title =
    String(productItem?.title || ldJson?.name || $('h1').first().text().trim() || slug).trim();

  const description = String(
    productItem?.description || ldJson?.description || $('meta[name="description"]').attr('content') || ''
  ).trim();

  const companies: any[] = Array.isArray(productItem?.production?.companies)
    ? productItem.production.companies
    : [];
  const developers = companies
    .filter((c) => String(c?.typeName || '').toLowerCase() === 'developer')
    .map((c) => String(c.name));
  const publishers = companies
    .filter((c) => String(c?.typeName || '').toLowerCase() === 'publisher')
    .map((c) => String(c.name));

  const developer =
    developers.join(', ') ||
    $('span:contains("Developer:")').parent().find('a').first().text().trim() ||
    '';
  const publisher =
    publishers.join(', ') ||
    (Array.isArray(ldJson?.publisher) ? ldJson.publisher.map((p: any) => p.name).join(', ') : '') ||
    '';

  const genres: string[] = Array.isArray(productItem?.genres)
    ? productItem.genres.map((g: any) => String(g?.name || g)).filter(Boolean)
    : ldJson?.genre
      ? [String(ldJson.genre)]
      : [];

  const releaseDate = String(productItem?.releaseDate || ldJson?.datePublished || '').slice(0, 10);
  const coverUrl = buildCoverImageUrl(productItem, ldJson, $);

  const videoObj = productItem?.video;
  const videoUrl =
    videoObj?.embedUrl || videoObj?.manifestUrl || videoObj?.url || ldJson?.trailer?.embedUrl || null;
  const videoTitle = videoObj?.title || videoObj?.videoTitle || null;

  const rawPlatforms: any[] = Array.isArray(productItem?.platforms) ? productItem.platforms : [];
  const platforms: PlatformScore[] = [];

  for (const p of rawPlatforms) {
    const pName = String(p?.name || '');
    if (!pName) continue;
    const norm = normalizePlatform(p?.slug || pName);
    const metaScoreVal =
      typeof p?.criticScoreSummary?.score === 'number' && p.criticScoreSummary.score > 0
        ? Math.round(p.criticScoreSummary.score)
        : null;
    const criticCount = Number(p?.criticScoreSummary?.reviewCount ?? 0);

    platforms.push({
      name: pName,
      slug: norm.slug,
      shortCode: norm.shortCode,
      metascore: metaScoreVal,
      userscore: null,
      criticCount,
      userCount: 0,
      isLead: Boolean(p?.isLeadPlatform),
    });
  }

  // Fallback platform if platforms array was empty
  if (platforms.length === 0 && productItem?.platform) {
    const norm = normalizePlatform(String(productItem.platform));
    const score =
      typeof productItem?.criticScoreSummary?.score === 'number'
        ? Math.round(productItem.criticScoreSummary.score)
        : null;
    platforms.push({
      name: String(productItem.platform),
      slug: norm.slug,
      shortCode: norm.shortCode,
      metascore: score && score > 0 ? score : null,
      userscore: null,
      criticCount: Number(productItem?.criticScoreSummary?.reviewCount ?? 0),
      userCount: 0,
      isLead: true,
    });
  }

  // Apply lead platform user score from initial page
  const leadPlat = platforms.find((p) => p.isLead) || platforms[0];
  if (leadPlat && leadUserSummary && typeof leadUserSummary.score === 'number' && leadUserSummary.reviewCount > 0) {
    leadPlat.userscore = leadUserSummary.score > 0 ? Number(leadUserSummary.score.toFixed(1)) : null;
    leadPlat.userCount = Number(leadUserSummary.reviewCount ?? 0);
  }

  // Fetch per-platform user scores for additional platforms (up to 4 extra platforms, 2 at a time)
  const extraPlats = platforms.filter((p) => p !== leadPlat).slice(0, 4);
  for (let i = 0; i < extraPlats.length; i += 2) {
    const chunk = extraPlats.slice(i, i + 2);
    const userResults = await Promise.all(
      chunk.map((p) => fetchPlatformUserScore(slug, p.slug))
    );
    chunk.forEach((p, idx) => {
      p.userscore = userResults[idx].userscore;
      p.userCount = userResults[idx].userCount;
    });
  }

  const metaScores = platforms.map((p) => p.metascore).filter((s): s is number => s !== null);
  const userScores = platforms.map((p) => p.userscore).filter((s): s is number => s !== null);

  return {
    slug,
    title,
    coverUrl,
    developer,
    publisher,
    genres,
    description,
    videoUrl,
    videoTitle,
    releaseDate,
    metacriticUrl: url,
    platforms,
    bestMetascore: metaScores.length > 0 ? Math.max(...metaScores) : null,
    bestUserscore: userScores.length > 0 ? Math.max(...userScores) : null,
  };
}

export async function fetchReviews(
  slug: string,
  type: 'critic' | 'user',
  maxItems = 25
): Promise<ScrapedReviewItem[]> {
  const pathPart = type === 'critic' ? 'critic-reviews' : 'user-reviews';
  const url = `https://www.metacritic.com/game/${slug}/${pathPart}/`;
  try {
    const html = await fetchHtml(url, 15000, 1);
    const payload = extractNuxtPayload(html);
    if (payload?.data) {
      const pageKey = Object.keys(payload.data).find((k) => k.startsWith('loadPage:'));
      const comps = pageKey ? payload.data[pageKey]?.components : null;
      if (Array.isArray(comps)) {
        const listComp = comps.find((c: any) => Array.isArray(c?.data?.items));
        const items: any[] = listComp?.data?.items || [];
        const parsed = items
          .filter((it) => it && typeof it.quote === 'string' && it.quote.trim().length > 0)
          .slice(0, maxItems)
          .map((it) => ({
            quote: String(it.quote).trim(),
            score: typeof it.score === 'number' ? it.score : null,
            author: String(it.publicationName || it.author || 'Anonymous'),
            platform: String(it.platform || it.reviewedProduct?.platform?.name || ''),
          }));
        if (parsed.length > 0) return parsed;
      }
    }

    // HTML fallback if Nuxt payload structure did not contain review items
    const $ = cheerio.load(html);
    const fallbackItems: ScrapedReviewItem[] = [];
    $('.c-siteReview, [data-testid="product-review"]').each((_, el) => {
      if (fallbackItems.length >= maxItems) return;
      const quote = $(el).find('.c-siteReview_quote span, .c-siteReview_quote').first().text().trim();
      if (!quote) return;
      const rawScore = $(el).find('.c-siteReviewScore span').first().text().trim();
      const parsedScore = rawScore ? Number(rawScore) : NaN;
      const author =
        $(el).find('.c-siteReviewHeader_publicationName, .c-siteReviewHeader_username').first().text().trim() ||
        'Anonymous';
      const platform = $(el).find('.c-siteReview_platform').first().text().trim();
      fallbackItems.push({
        quote,
        score: Number.isFinite(parsedScore) ? parsedScore : null,
        author,
        platform,
      });
    });

    return fallbackItems;
  } catch {
    return [];
  }
}
