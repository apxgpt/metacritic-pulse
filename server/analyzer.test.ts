import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeLetsPlayLocally, summarizeReviewsLocally } from './analyzer.ts';

test('summarizeReviewsLocally extracts real review quotes for likes, dislikes, and factual verdict', () => {
  const summary = summarizeReviewsLocally('Sample RPG', 'critic', [
    { quote: 'Amazing combat mechanics and beautiful open world exploration.', score: 90, author: 'Outlet A', platform: 'PC' },
    { quote: 'Great story and characters with strong music soundtrack.', score: 85, author: 'Outlet B', platform: 'PC' },
    { quote: 'Severe frame rate stutter and bugs hurt the experience.', score: 55, author: 'Outlet C', platform: 'PC' },
  ]);

  assert.equal(summary.source, 'local-nlp');
  assert.equal(summary.reviewCountAnalyzed, 3);
  assert.equal(summary.likes.length, 2);
  assert.ok(summary.likes[0].includes('Outlet A (90)'));
  assert.ok(summary.likes[0].includes('Amazing combat mechanics'));
  assert.equal(summary.dislikes.length, 1);
  assert.ok(summary.dislikes[0].includes('Outlet C (55)'));
  assert.ok(summary.dislikes[0].includes('Severe frame rate stutter'));
  assert.ok(summary.verdict.includes('Sample RPG'));
});

test('summarizeReviewsLocally returns empty dislikes when all real reviews are purely positive', () => {
  const summary = summarizeReviewsLocally('Pure Hit', 'critic', [
    { quote: 'Incredible level design from start to finish.', score: 95, author: 'Outlet X', platform: 'PS5' },
  ]);
  assert.equal(summary.likes.length, 1);
  assert.equal(summary.dislikes.length, 0);
});

test('summarizeReviewsLocally handles empty review arrays cleanly', () => {
  const summary = summarizeReviewsLocally('New Game', 'user', []);
  assert.equal(summary.source, 'none');
  assert.equal(summary.reviewCountAnalyzed, 0);
  assert.equal(summary.likes.length, 0);
});

test('analyzeLetsPlayLocally formats real captions and factual metadata without fabricated commentary', () => {
  const result = analyzeLetsPlayLocally('Sample RPG', {
    videoId: 'abc12345678',
    title: "Sample RPG Let's Play Part 1",
    channelName: 'GamerChannel',
    viewCountText: '500,000 views',
    viewCount: 500000,
    durationText: '25:10',
    videoUrl: 'https://www.youtube.com/watch?v=abc12345678',
    thumbnailUrl: 'https://i.ytimg.com/vi/abc12345678/hqdefault.jpg',
    snippet: 'First look at combat and exploration.',
    captionsText: 'Welcome back everyone today we are checking out the opening dungeon and combat system of Sample RPG.',
  });

  assert.ok(result !== null);
  assert.equal(result.source, 'captions');
  assert.ok(result.transcriptText.includes('opening dungeon'));
  assert.ok(result.conclusion.includes('GamerChannel'));
});
