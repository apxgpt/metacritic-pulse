import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  CrawlRunHistoryItem,
  DailyCrawlProgress,
  GameRecord,
  PlatformScore,
  ReviewSummary,
  YoutubeLetsPlay,
} from '../src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'metacritic.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS games (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    cover_url TEXT NOT NULL DEFAULT '',
    developer TEXT NOT NULL DEFAULT '',
    publisher TEXT NOT NULL DEFAULT '',
    genres_json TEXT NOT NULL DEFAULT '[]',
    description TEXT NOT NULL DEFAULT '',
    video_url TEXT,
    video_title TEXT,
    release_date TEXT NOT NULL DEFAULT '',
    metacritic_url TEXT NOT NULL,
    platforms_json TEXT NOT NULL DEFAULT '[]',
    best_metascore INTEGER,
    best_userscore REAL,
    critic_summary_json TEXT NOT NULL,
    user_summary_json TEXT NOT NULL,
    youtube_letsplay_json TEXT,
    embedding_json TEXT,
    last_processed_date TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS crawl_state (
    crawl_date TEXT PRIMARY KEY,
    new_releases_done INTEGER NOT NULL DEFAULT 0,
    next_browse_page INTEGER NOT NULL DEFAULT 1,
    processed_slugs_json TEXT NOT NULL DEFAULT '[]',
    last_run_at TEXT
  );

  CREATE TABLE IF NOT EXISTS worker_runs (
    id TEXT PRIMARY KEY,
    trigger_type TEXT NOT NULL,
    status TEXT NOT NULL,
    source_label TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    processed_count INTEGER NOT NULL DEFAULT 0,
    created_count INTEGER NOT NULL DEFAULT 0,
    updated_count INTEGER NOT NULL DEFAULT 0,
    error_count INTEGER NOT NULL DEFAULT 0
  );

  UPDATE worker_runs
  SET status = 'failed', finished_at = COALESCE(finished_at, datetime('now'))
  WHERE status = 'running';
`);

export function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function rowToGame(row: Record<string, unknown>): GameRecord {
  const safeParse = <T>(raw: unknown, fallback: T): T => {
    if (typeof raw !== 'string' || !raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };

  return {
    slug: String(row.slug),
    title: String(row.title),
    coverUrl: String(row.cover_url ?? ''),
    developer: String(row.developer ?? ''),
    publisher: String(row.publisher ?? ''),
    genres: safeParse<string[]>(row.genres_json, []),
    description: String(row.description ?? ''),
    videoUrl: row.video_url ? String(row.video_url) : null,
    videoTitle: row.video_title ? String(row.video_title) : null,
    releaseDate: String(row.release_date ?? ''),
    metacriticUrl: String(row.metacritic_url),
    platforms: safeParse<PlatformScore[]>(row.platforms_json, []),
    bestMetascore: typeof row.best_metascore === 'number' ? row.best_metascore : null,
    bestUserscore: typeof row.best_userscore === 'number' ? row.best_userscore : null,
    criticSummary: safeParse<ReviewSummary>(row.critic_summary_json, {
      likes: [],
      dislikes: [],
      verdict: 'Недостаточно отзывов критиков для анализа.',
      reviewCountAnalyzed: 0,
      generatedAt: '',
      source: 'none',
    }),
    userSummary: safeParse<ReviewSummary>(row.user_summary_json, {
      likes: [],
      dislikes: [],
      verdict: 'Недостаточно отзывов игроков для анализа.',
      reviewCountAnalyzed: 0,
      generatedAt: '',
      source: 'none',
    }),
    youtubeLetsPlay: safeParse<YoutubeLetsPlay | null>(row.youtube_letsplay_json, null),
    embedding: safeParse<number[] | null>(row.embedding_json, null),
    lastProcessedDate: String(row.last_processed_date ?? ''),
    updatedAt: String(row.updated_at),
    createdAt: String(row.created_at),
  };
}

export function getAllGames(): GameRecord[] {
  const stmt = db.prepare('SELECT * FROM games ORDER BY updated_at DESC');
  const rows = stmt.all() as Record<string, unknown>[];
  return rows.map(rowToGame);
}

export function getGameBySlug(slug: string): GameRecord | null {
  const stmt = db.prepare('SELECT * FROM games WHERE slug = ?');
  const row = stmt.get(slug) as Record<string, unknown> | undefined;
  return row ? rowToGame(row) : null;
}

export function getTotalGamesCount(): number {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM games').get() as { cnt: number };
  return row?.cnt ?? 0;
}

export function upsertGame(game: GameRecord): { isNew: boolean } {
  const existing = getGameBySlug(game.slug);
  const now = new Date().toISOString();
  const createdAt = existing?.createdAt || game.createdAt || now;
  const updatedAt = game.updatedAt || now;

  db.prepare(`
    INSERT INTO games (
      slug, title, cover_url, developer, publisher, genres_json, description,
      video_url, video_title, release_date, metacritic_url, platforms_json,
      best_metascore, best_userscore, critic_summary_json, user_summary_json,
      youtube_letsplay_json, embedding_json, last_processed_date, updated_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      cover_url = CASE WHEN excluded.cover_url != '' THEN excluded.cover_url ELSE games.cover_url END,
      developer = excluded.developer,
      publisher = excluded.publisher,
      genres_json = excluded.genres_json,
      description = excluded.description,
      video_url = excluded.video_url,
      video_title = excluded.video_title,
      release_date = excluded.release_date,
      metacritic_url = excluded.metacritic_url,
      platforms_json = excluded.platforms_json,
      best_metascore = excluded.best_metascore,
      best_userscore = excluded.best_userscore,
      critic_summary_json = excluded.critic_summary_json,
      user_summary_json = excluded.user_summary_json,
      youtube_letsplay_json = COALESCE(excluded.youtube_letsplay_json, games.youtube_letsplay_json),
      embedding_json = COALESCE(excluded.embedding_json, games.embedding_json),
      last_processed_date = excluded.last_processed_date,
      updated_at = excluded.updated_at
  `).run(
    game.slug,
    game.title,
    game.coverUrl,
    game.developer,
    game.publisher,
    JSON.stringify(game.genres),
    game.description,
    game.videoUrl,
    game.videoTitle,
    game.releaseDate,
    game.metacriticUrl,
    JSON.stringify(game.platforms),
    game.bestMetascore,
    game.bestUserscore,
    JSON.stringify(game.criticSummary),
    JSON.stringify(game.userSummary),
    game.youtubeLetsPlay ? JSON.stringify(game.youtubeLetsPlay) : null,
    game.embedding ? JSON.stringify(game.embedding) : null,
    game.lastProcessedDate,
    updatedAt,
    createdAt
  );

  return { isNew: !existing };
}

export function getGamesWithoutCover(): Array<{
  slug: string;
  title: string;
  youtubeThumbnailUrl: string | null;
}> {
  const rows = db
    .prepare("SELECT slug, title, youtube_letsplay_json FROM games WHERE cover_url = '' OR cover_url IS NULL")
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => {
    let youtubeThumbnailUrl: string | null = null;
    if (typeof r.youtube_letsplay_json === 'string' && r.youtube_letsplay_json) {
      try {
        const parsed = JSON.parse(r.youtube_letsplay_json) as YoutubeLetsPlay;
        youtubeThumbnailUrl = parsed?.thumbnailUrl || null;
      } catch {
        youtubeThumbnailUrl = null;
      }
    }
    return {
      slug: String(r.slug),
      title: String(r.title),
      youtubeThumbnailUrl,
    };
  });
}

export function updateGameCover(slug: string, coverUrl: string): void {
  if (!coverUrl) return;
  db.prepare('UPDATE games SET cover_url = ? WHERE slug = ?').run(coverUrl, slug);
}

export function getDailyCrawlProgress(dateStr = getTodayDateStr()): DailyCrawlProgress {
  const row = db.prepare('SELECT * FROM crawl_state WHERE crawl_date = ?').get(dateStr) as
    | Record<string, unknown>
    | undefined;

  if (!row) {
    return {
      crawlDate: dateStr,
      newReleasesDone: false,
      nextBrowsePage: 1,
      processedTodayCount: 0,
      processedSlugsToday: [],
      lastRunAt: null,
    };
  }

  let slugs: string[] = [];
  try {
    slugs = JSON.parse(String(row.processed_slugs_json || '[]')) as string[];
  } catch {
    slugs = [];
  }

  return {
    crawlDate: String(row.crawl_date),
    newReleasesDone: Number(row.new_releases_done) === 1,
    nextBrowsePage: Number(row.next_browse_page) || 1,
    processedTodayCount: slugs.length,
    processedSlugsToday: slugs,
    lastRunAt: row.last_run_at ? String(row.last_run_at) : null,
  };
}

export function saveDailyCrawlProgress(progress: DailyCrawlProgress): void {
  db.prepare(`
    INSERT INTO crawl_state (crawl_date, new_releases_done, next_browse_page, processed_slugs_json, last_run_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(crawl_date) DO UPDATE SET
      new_releases_done = excluded.new_releases_done,
      next_browse_page = excluded.next_browse_page,
      processed_slugs_json = excluded.processed_slugs_json,
      last_run_at = excluded.last_run_at
  `).run(
    progress.crawlDate,
    progress.newReleasesDone ? 1 : 0,
    progress.nextBrowsePage,
    JSON.stringify(progress.processedSlugsToday),
    progress.lastRunAt
  );
}

export function resetDailyCrawlProgress(dateStr = getTodayDateStr()): void {
  db.prepare('DELETE FROM crawl_state WHERE crawl_date = ?').run(dateStr);
}

export function insertWorkerRun(run: CrawlRunHistoryItem): void {
  db.prepare(`
    INSERT INTO worker_runs (id, trigger_type, status, source_label, started_at, finished_at, processed_count, created_count, updated_count, error_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      status = excluded.status,
      source_label = excluded.source_label,
      finished_at = excluded.finished_at,
      processed_count = excluded.processed_count,
      created_count = excluded.created_count,
      updated_count = excluded.updated_count,
      error_count = excluded.error_count
  `).run(
    run.id,
    run.trigger,
    run.status,
    run.sourceLabel,
    run.startedAt,
    run.finishedAt,
    run.processedCount,
    run.createdCount,
    run.updatedCount,
    run.errorCount
  );
}

export function getRecentWorkerRuns(limit = 10): CrawlRunHistoryItem[] {
  const rows = db.prepare('SELECT * FROM worker_runs ORDER BY started_at DESC LIMIT ?').all(limit) as Record<
    string,
    unknown
  >[];
  return rows.map((r) => ({
    id: String(r.id),
    trigger: (r.trigger_type === 'scheduler' ? 'scheduler' : 'manual') as 'scheduler' | 'manual',
    status: (r.status as CrawlRunHistoryItem['status']) || 'completed',
    sourceLabel: String(r.source_label),
    startedAt: String(r.started_at),
    finishedAt: r.finished_at ? String(r.finished_at) : null,
    processedCount: Number(r.processed_count ?? 0),
    createdCount: Number(r.created_count ?? 0),
    updatedCount: Number(r.updated_count ?? 0),
    errorCount: Number(r.error_count ?? 0),
  }));
}

