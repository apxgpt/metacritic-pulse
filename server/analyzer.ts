import type { ScrapedReviewItem } from './metacritic.ts';
import type { YoutubeSearchCandidate } from './youtube.ts';
import type { ReviewSummary, YoutubeLetsPlay } from '../src/types.ts';

const CRITIQUE_TERMS_RE =
  /\b(unfortunately|downside|flaw|flaws|drawback|drawbacks|issue|issues|problem|problems|bug|bugs|glitch|glitches|crash|crashes|stutter|stutters|fps|frame rate|clunky|repetitive|boring|lack|lacks|lacking|weak|short|slow|disappoint\w*|tedious|annoying|frustrat\w*|overpriced|dated|janky|jank|quirks|rough|uneven|mediocre|underwhelming)\b/i;

function isPositiveReview(r: ScrapedReviewItem, audience: 'critic' | 'user'): boolean {
  if (r.score !== null) {
    return audience === 'critic' ? r.score >= 75 : r.score >= 7;
  }
  return !CRITIQUE_TERMS_RE.test(r.quote);
}

function isNegativeOrMixedReview(r: ScrapedReviewItem, audience: 'critic' | 'user'): boolean {
  if (r.score !== null) {
    return audience === 'critic' ? r.score < 75 : r.score < 7;
  }
  return CRITIQUE_TERMS_RE.test(r.quote);
}

function cleanExcerpt(text: string, maxLen = 190): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trim()}…`;
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}

function formatReviewCitation(r: ScrapedReviewItem, excerpt: string): string {
  const scorePart = r.score !== null ? ` (${r.score})` : '';
  const platformPart = r.platform ? ` [${r.platform}]` : '';
  return `${r.author}${scorePart}${platformPart}: "${cleanExcerpt(excerpt, 175)}"`;
}

export function summarizeReviewsLocally(
  gameTitle: string,
  audience: 'critic' | 'user',
  reviews: ScrapedReviewItem[]
): ReviewSummary {
  const now = new Date().toISOString();
  if (reviews.length === 0) {
    return {
      likes: [],
      dislikes: [],
      verdict:
        audience === 'critic'
          ? 'Отзывы критиков на Metacritic для этой игры пока отсутствуют.'
          : 'Пользовательские отзывы на Metacritic для этой игры пока отсутствуют.',
      reviewCountAnalyzed: 0,
      generatedAt: now,
      source: 'none',
    };
  }

  const positiveReviews = reviews
    .filter((r) => isPositiveReview(r, audience))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const likes: string[] = [];
  const seenLikeAuthors = new Set<string>();
  for (const r of positiveReviews) {
    if (seenLikeAuthors.has(r.author)) continue;
    seenLikeAuthors.add(r.author);
    const sentences = splitSentences(r.quote);
    const positiveSentence =
      sentences.find((s) => !CRITIQUE_TERMS_RE.test(s)) || sentences[0] || r.quote;
    likes.push(formatReviewCitation(r, positiveSentence));
    if (likes.length >= 4) break;
  }

  const negativeReviews = reviews
    .filter((r) => isNegativeOrMixedReview(r, audience))
    .sort((a, b) => (a.score ?? 100) - (b.score ?? 100));

  const dislikes: string[] = [];
  const seenDislikeAuthors = new Set<string>();

  for (const r of negativeReviews) {
    if (seenDislikeAuthors.has(r.author)) continue;
    seenDislikeAuthors.add(r.author);
    const sentences = splitSentences(r.quote);
    const criticalSentence =
      sentences.find((s) => CRITIQUE_TERMS_RE.test(s)) || sentences[0] || r.quote;
    dislikes.push(formatReviewCitation(r, criticalSentence));
    if (dislikes.length >= 4) break;
  }

  // If all reviews were high-scored, extract only real critical clauses directly present inside those reviews
  if (dislikes.length === 0) {
    for (const r of reviews) {
      if (seenDislikeAuthors.has(r.author)) continue;
      const sentences = splitSentences(r.quote);
      const caveatSentence = sentences.find((s) => CRITIQUE_TERMS_RE.test(s));
      if (caveatSentence) {
        seenDislikeAuthors.add(r.author);
        dislikes.push(formatReviewCitation(r, caveatSentence));
        if (dislikes.length >= 3) break;
      }
    }
  }

  const scored = reviews.map((r) => r.score).filter((s): s is number => s !== null);
  const avgScore =
    scored.length > 0
      ? Number((scored.reduce((acc, s) => acc + s, 0) / scored.length).toFixed(audience === 'user' ? 1 : 0))
      : null;

  const audienceText = audience === 'critic' ? 'критиков' : 'игроков';
  const posPct = Math.round((positiveReviews.length / reviews.length) * 100);
  const scorePart = avgScore !== null ? `, средний балл: ${avgScore}` : '';
  const verdict = `Проанализировано ${reviews.length} реальных отзывов ${audienceText} для «${gameTitle}»${scorePart}. Позитивных оценок: ${positiveReviews.length} (${posPct}%), смешанных/критических: ${negativeReviews.length}.`;

  return {
    likes,
    dislikes,
    verdict,
    reviewCountAnalyzed: reviews.length,
    generatedAt: now,
    source: 'local-nlp',
  };
}

export function analyzeLetsPlayLocally(
  gameTitle: string,
  candidate: YoutubeSearchCandidate | null
): YoutubeLetsPlay | null {
  if (!candidate) return null;
  const now = new Date().toISOString();

  const hasCaptions = Boolean(candidate.captionsText && candidate.captionsText.trim().length > 40);
  const cleanCaptions = hasCaptions ? cleanExcerpt(candidate.captionsText, 1200) : '';
  const cleanSnippet = candidate.snippet ? cleanExcerpt(candidate.snippet, 400) : '';

  const transcriptText = hasCaptions
    ? cleanCaptions
    : cleanSnippet || `Текстовые субтитры и описание для ролика «${candidate.title}» недоступны на YouTube.`;

  const durationNote = candidate.durationText ? `, ${candidate.durationText}` : '';
  const viewsNote = candidate.viewCountText ? `, ${candidate.viewCountText}` : '';
  const keySentences = hasCaptions ? splitSentences(cleanCaptions).slice(0, 2).join(' ') : cleanSnippet;
  const conclusion = keySentences
    ? `${candidate.channelName} (${gameTitle}${viewsNote}${durationNote}): ${cleanExcerpt(keySentences, 260)}`
    : `${candidate.title} — ${candidate.channelName} (${viewsNote.replace(/^,\s*/, '')}${durationNote}).`;

  return {
    videoId: candidate.videoId,
    title: candidate.title,
    channelName: candidate.channelName,
    viewCountText: candidate.viewCountText,
    viewCount: candidate.viewCount,
    durationText: candidate.durationText,
    videoUrl: candidate.videoUrl,
    thumbnailUrl: candidate.thumbnailUrl,
    transcriptText,
    conclusion,
    analyzedAt: now,
    source: hasCaptions ? 'captions' : 'metadata-only',
  };
}
