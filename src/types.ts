export type UiLocale = 'ru' | 'en';

export type ScoreTier = 'favorable' | 'mixed' | 'unfavorable' | 'tbd';

export interface PlatformScore {
  name: string;
  slug: string;
  shortCode: string;
  metascore: number | null;
  userscore: number | null;
  criticCount: number;
  userCount: number;
  isLead?: boolean;
}

export interface ReviewSummary {
  likes: string[];
  dislikes: string[];
  verdict: string;
  reviewCountAnalyzed: number;
  generatedAt: string;
  source: 'local-nlp' | 'none';
  error?: string;
}

export interface YoutubeLetsPlay {
  videoId: string;
  title: string;
  channelName: string;
  viewCountText: string;
  viewCount: number;
  durationText: string;
  videoUrl: string;
  thumbnailUrl: string;
  transcriptText: string;
  conclusion: string;
  analyzedAt: string;
  source: 'captions' | 'metadata-only';
  error?: string;
}

export interface SimilarGameRef {
  slug: string;
  title: string;
  coverUrl: string;
  developer: string;
  bestMetascore: number | null;
  bestUserscore: number | null;
  similarityScore: number;
  platforms: string[];
}

export interface GameRecord {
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
  criticSummary: ReviewSummary;
  userSummary: ReviewSummary;
  youtubeLetsPlay: YoutubeLetsPlay | null;
  embedding: number[] | null;
  lastProcessedDate: string;
  updatedAt: string;
  createdAt: string;
}

export interface GameDetailResponse extends GameRecord {
  similarGames: SimilarGameRef[];
}

export type SortOption = 'metascore_desc' | 'userscore_desc' | 'release_desc' | 'updated_desc' | 'title_asc';

export interface WorkerSlotStatus {
  id: string;
  name: string;
  role: string;
  state: 'idle' | 'busy' | 'error';
  currentTask: string;
  gameSlug: string | null;
  updatedAt: string;
}

export interface WorkerLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  workerName: string;
  message: string;
}

export interface DailyCrawlProgress {
  crawlDate: string;
  newReleasesDone: boolean;
  nextBrowsePage: number;
  processedTodayCount: number;
  processedSlugsToday: string[];
  lastRunAt: string | null;
}

export interface CrawlRunHistoryItem {
  id: string;
  trigger: 'scheduler' | 'manual';
  status: 'running' | 'completed' | 'failed';
  sourceLabel: string;
  startedAt: string;
  finishedAt: string | null;
  processedCount: number;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
}

export interface WorkerStateSnapshot {
  status: 'idle' | 'running' | 'error';
  currentRunId: string | null;
  trigger: 'scheduler' | 'manual' | null;
  sourceLabel: string;
  totalInBatch: number;
  processedInBatch: number;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  currentGameTitle: string | null;
  startedAt: string | null;
  nextScheduledRunAt: string;
  totalGamesInDb: number;
  dailyProgress: DailyCrawlProgress;
  workers: WorkerSlotStatus[];
  logs: WorkerLogEntry[];
  recentRuns: CrawlRunHistoryItem[];
}
