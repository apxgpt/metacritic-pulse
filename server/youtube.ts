import { parseYoutubeViews } from '../src/utils/gameLogic.ts';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

export interface YoutubeSearchCandidate {
  videoId: string;
  title: string;
  channelName: string;
  viewCountText: string;
  viewCount: number;
  durationText: string;
  videoUrl: string;
  thumbnailUrl: string;
  snippet: string;
  captionsText: string;
}

const EXCLUDE_TITLE_RE = /\b(rap|song|music video|parody|soundtrack|ost|trailer only|shorts)\b/i;

function extractCaptionTextFromHtml(html: string): string {
  const match = html.match(/"captionTracks":(\[[^\]]+\])/);
  if (!match?.[1]) return '';
  try {
    const tracks = JSON.parse(match[1]) as Array<{ baseUrl?: string; languageCode?: string }>;
    const preferred = tracks.find((t) => t.languageCode?.startsWith('en')) || tracks[0];
    return preferred?.baseUrl || '';
  } catch {
    return '';
  }
}

async function fetchYoutubeCaptionsIfAvailable(videoId: string): Promise<string> {
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9' },
      signal: AbortSignal.timeout(8000),
    });
    if (!watchRes.ok) return '';
    const html = await watchRes.text();
    const captionUrl = extractCaptionTextFromHtml(html);
    if (!captionUrl) return '';
    const capRes = await fetch(`${captionUrl}&fmt=json3`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    if (!capRes.ok) return '';
    const data = (await capRes.json()) as {
      events?: Array<{ segs?: Array<{ utf8?: string }> }>;
    };
    const words = (data.events || [])
      .flatMap((e) => (e.segs || []).map((s) => s.utf8 || ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    return words.slice(0, 6000);
  } catch {
    return '';
  }
}

const TITLE_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'part',
  'one',
  'two',
  'game',
  'edition',
  'remastered',
  'demo',
]);

function extractSignificantTokens(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9а-яё\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !TITLE_STOP_WORDS.has(w));
}

function videoMatchesGameTitle(gameTitle: string, videoTitle: string): boolean {
  const cleanedGame = gameTitle
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/[:\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  const normalizedVideo = videoTitle
    .replace(/[:\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  if (cleanedGame.length >= 4 && normalizedVideo.includes(cleanedGame)) {
    return true;
  }
  const tokens = extractSignificantTokens(gameTitle);
  if (tokens.length <= 2) {
    return false;
  }
  const videoTokens = new Set(extractSignificantTokens(videoTitle));
  let matched = 0;
  for (const tok of tokens) {
    if (videoTokens.has(tok) || normalizedVideo.includes(tok)) matched += 1;
  }
  return matched / tokens.length >= 0.75;
}

export async function findTopLetsPlayVideo(gameTitle: string): Promise<YoutubeSearchCandidate | null> {
  try {
    const query = `${gameTitle} lets play gameplay`;
    // sp=CAMSAhAB sorts YouTube search results by View Count (Videos only)
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=CAMSAhAB`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const ytMatch = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!ytMatch?.[1]) return null;

    const ytData = JSON.parse(ytMatch[1]) as any;
    const sections =
      ytData?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];

    const candidates: YoutubeSearchCandidate[] = [];

    for (const sec of sections) {
      const items = sec?.itemSectionRenderer?.contents || [];
      for (const item of items) {
        const vr = item?.videoRenderer;
        if (!vr?.videoId) continue;
        const title = (vr.title?.runs || []).map((r: any) => r.text || '').join('').trim();
        if (!title || EXCLUDE_TITLE_RE.test(title) || !videoMatchesGameTitle(gameTitle, title)) continue;
        const viewCountText = String(vr.viewCountText?.simpleText || vr.shortViewCountText?.simpleText || '');
        const viewCount = parseYoutubeViews(viewCountText);
        const channelName = String(vr.ownerText?.runs?.[0]?.text || 'Unknown Channel');
        const durationText = String(vr.lengthText?.simpleText || '');
        const snippet = (vr.detailedMetadataSnippets?.[0]?.snippetText?.runs || [])
          .map((r: any) => r.text || '')
          .join('')
          .trim();

        candidates.push({
          videoId: String(vr.videoId),
          title,
          channelName,
          viewCountText: viewCountText || '—',
          viewCount,
          durationText,
          videoUrl: `https://www.youtube.com/watch?v=${vr.videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`,
          snippet,
          captionsText: '',
        });
      }
    }

    if (candidates.length === 0) return null;

    // Ensure sorted strictly by highest viewCount
    candidates.sort((a, b) => b.viewCount - a.viewCount);
    const best = candidates[0];
    best.captionsText = await fetchYoutubeCaptionsIfAvailable(best.videoId);
    return best;
  } catch {
    return null;
  }
}
