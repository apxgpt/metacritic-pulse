const ALLOWED_IMAGE_HOST_SUFFIXES = [
  'metacritic.com',
  'ytimg.com',
  'youtube.com',
  'steamstatic.com',
  'akamaihd.net',
  'steamusercontent.com',
  'jwplayer.com',
  'jwpcdn.com',
  'jwplatform.com',
];

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

interface CachedImage {
  buffer: Buffer;
  contentType: string;
  cachedAt: number;
}

const imageCache = new Map<string, CachedImage>();

export function normalizeExternalImageUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('//')) {
    trimmed = `https:${trimmed}`;
  } else if (trimmed.startsWith('/')) {
    trimmed = `https://www.metacritic.com${trimmed}`;
  }
  if (!/^https?:\/\//i.test(trimmed)) return '';
  if (/favicon\.svg|metacritic-logo|default-avatar/i.test(trimmed)) return '';
  return trimmed;
}

export function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) {
      return false;
    }
    return ALLOWED_IMAGE_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export async function fetchProxiedImage(rawUrl: string): Promise<{ buffer: Buffer; contentType: string }> {
  const normalized = normalizeExternalImageUrl(rawUrl);
  if (!normalized || !isAllowedImageUrl(normalized)) {
    throw new Error('Disallowed or invalid image URL');
  }

  const now = Date.now();
  const cached = imageCache.get(normalized);
  if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
    // Refresh LRU order
    imageCache.delete(normalized);
    imageCache.set(normalized, cached);
    return { buffer: cached.buffer, contentType: cached.contentType };
  }

  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
  };

  if (normalized.includes('metacritic.com')) {
    headers.Referer = 'https://www.metacritic.com/';
  }

  const res = await fetch(normalized, {
    headers,
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`Upstream image HTTP ${res.status}`);
  }

  const contentType = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
  if (!contentType.startsWith('image/')) {
    throw new Error(`Unexpected image content-type: ${contentType}`);
  }

  const arrayBuf = await res.arrayBuffer();
  if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_IMAGE_BYTES) {
    throw new Error(`Invalid image byte size: ${arrayBuf.byteLength}`);
  }

  const buffer = Buffer.from(arrayBuf);
  if (imageCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey) imageCache.delete(oldestKey);
  }
  imageCache.set(normalized, { buffer, contentType, cachedAt: now });

  return { buffer, contentType };
}
