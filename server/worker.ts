import crypto from 'node:crypto';
import type { Response } from 'express';
import {
  getDailyCrawlProgress,
  getGameBySlug,
  getGamesWithoutCover,
  getRecentWorkerRuns,
  getTodayDateStr,
  getTotalGamesCount,
  insertWorkerRun,
  resetDailyCrawlProgress,
  saveDailyCrawlProgress,
  updateGameCover,
  upsertGame,
} from './db.ts';
import {
  fetchBrowseNewSlugs,
  fetchGameDetails,
  fetchNewReleasesSlugs,
  fetchReviews,
  findSteamFallbackCover,
} from './metacritic.ts';
import { findTopLetsPlayVideo } from './youtube.ts';
import { analyzeLetsPlayLocally, summarizeReviewsLocally } from './analyzer.ts';
import { selectNextCrawlTargets } from '../src/utils/gameLogic.ts';
import type {
  CrawlRunHistoryItem,
  GameRecord,
  WorkerLogEntry,
  WorkerSlotStatus,
  WorkerStateSnapshot,
} from '../src/types.ts';

const ONE_HOUR_MS = 60 * 60 * 1000;
const BATCH_SIZE = 20;
const CONCURRENCY = 2;

const sseClients = new Set<Response>();

let nextScheduledRunAt = new Date(Date.now() + ONE_HOUR_MS).toISOString();
let schedulerTimer: NodeJS.Timeout | null = null;

const initialWorkers: WorkerSlotStatus[] = [
  {
    id: 'worker-1',
    name: 'Воркер #1',
    role: 'Metacritic + Отзывы',
    state: 'idle',
    currentTask: 'Ожидание запуска',
    gameSlug: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'worker-2',
    name: 'Воркер #2',
    role: 'Metacritic + Отзывы',
    state: 'idle',
    currentTask: 'Ожидание запуска',
    gameSlug: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'worker-analyzer',
    name: 'Анализатор',
    role: 'Отзывы и летсплеи YouTube',
    state: 'idle',
    currentTask: 'Ожидание данных',
    gameSlug: null,
    updatedAt: new Date().toISOString(),
  },
];

const state: {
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
  workers: WorkerSlotStatus[];
  logs: WorkerLogEntry[];
} = {
  status: 'idle',
  currentRunId: null,
  trigger: null,
  sourceLabel: 'Games · New Releases',
  totalInBatch: 0,
  processedInBatch: 0,
  createdCount: 0,
  updatedCount: 0,
  errorCount: 0,
  currentGameTitle: null,
  startedAt: null,
  workers: initialWorkers,
  logs: [
    {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      level: 'info',
      workerName: 'Планировщик',
      message: 'Сервис запущен. Автоматический сбор настроен с интервалом 1 раз в час.',
    },
  ],
};

export function getWorkerSnapshot(): WorkerStateSnapshot {
  const dailyProgress = getDailyCrawlProgress();
  return {
    status: state.status,
    currentRunId: state.currentRunId,
    trigger: state.trigger,
    sourceLabel: state.sourceLabel,
    totalInBatch: state.totalInBatch,
    processedInBatch: state.processedInBatch,
    createdCount: state.createdCount,
    updatedCount: state.updatedCount,
    errorCount: state.errorCount,
    currentGameTitle: state.currentGameTitle,
    startedAt: state.startedAt,
    nextScheduledRunAt,
    totalGamesInDb: getTotalGamesCount(),
    dailyProgress,
    workers: state.workers.map((w) => ({ ...w })),
    logs: state.logs.slice(0, 80),
    recentRuns: getRecentWorkerRuns(10),
  };
}

function broadcastEvent(eventName: string, payload: unknown): void {
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(serialized);
    } catch {
      sseClients.delete(res);
    }
  }
}

function broadcastSnapshot(): void {
  broadcastEvent('snapshot', getWorkerSnapshot());
}

function appendLog(level: WorkerLogEntry['level'], workerName: string, message: string): void {
  const entry: WorkerLogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    level,
    workerName,
    message,
  };
  state.logs.unshift(entry);
  if (state.logs.length > 120) {
    state.logs.length = 120;
  }
  broadcastEvent('log', entry);
}

function setWorkerSlot(
  id: string,
  patch: Partial<Pick<WorkerSlotStatus, 'state' | 'currentTask' | 'gameSlug'>>
): void {
  const slot = state.workers.find((w) => w.id === id);
  if (!slot) return;
  Object.assign(slot, patch, { updatedAt: new Date().toISOString() });
  broadcastSnapshot();
}

export function registerSseClient(res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  sseClients.add(res);
  res.write(`event: snapshot\ndata: ${JSON.stringify(getWorkerSnapshot())}\n\n`);

  const keepalive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepalive);
      sseClients.delete(res);
    }
  }, 20000);

  res.on('close', () => {
    clearInterval(keepalive);
    sseClients.delete(res);
  });
}

async function processSingleGame(slug: string, workerId: string, today: string): Promise<'created' | 'updated'> {
  const workerName = workerId === 'worker-1' ? 'Воркер #1' : 'Воркер #2';
  setWorkerSlot(workerId, { state: 'busy', currentTask: `Загрузка карточки /game/${slug}/`, gameSlug: slug });
  appendLog('info', workerName, `Парсинг Metacritic: ${slug}`);

  let analyzerUsed = false;
  try {
    const raw = await fetchGameDetails(slug);
    state.currentGameTitle = raw.title;

    setWorkerSlot(workerId, { state: 'busy', currentTask: `Сбор отзывов: ${raw.title}`, gameSlug: slug });
    const [criticReviews, userReviews, ytCandidate] = await Promise.all([
      fetchReviews(slug, 'critic', 25),
      fetchReviews(slug, 'user', 25),
      findTopLetsPlayVideo(raw.title),
    ]);

    const existing = getGameBySlug(slug);
    if (!raw.coverUrl) {
      const steamCover = await findSteamFallbackCover(raw.title);
      raw.coverUrl = steamCover || ytCandidate?.thumbnailUrl || existing?.coverUrl || '';
    }

    analyzerUsed = true;
    setWorkerSlot('worker-analyzer', {
      state: 'busy',
      currentTask: `Анализ отзывов и YouTube: ${raw.title}`,
      gameSlug: slug,
    });

    const criticSummary = summarizeReviewsLocally(raw.title, 'critic', criticReviews);
    const userSummary = summarizeReviewsLocally(raw.title, 'user', userReviews);
    const youtubeLetsPlay = analyzeLetsPlayLocally(raw.title, ytCandidate);

    const now = new Date().toISOString();
    const record: GameRecord = {
      ...raw,
      criticSummary,
      userSummary,
      youtubeLetsPlay: youtubeLetsPlay ?? existing?.youtubeLetsPlay ?? null,
      embedding: null,
      lastProcessedDate: today,
      updatedAt: now,
      createdAt: existing?.createdAt || now,
    };

    const { isNew } = upsertGame(record);
    appendLog(
      'success',
      workerName,
      `${isNew ? 'Добавлена' : 'Обновлена'} игра «${raw.title}» (Metascore: ${raw.bestMetascore ?? '—'}, платформ: ${raw.platforms.length})`
    );
    broadcastEvent('game:updated', { slug: record.slug, title: record.title, isNew });

    setWorkerSlot(workerId, { state: 'idle', currentTask: 'Готов к следующей задаче', gameSlug: null });
    return isNew ? 'created' : 'updated';
  } finally {
    if (analyzerUsed) {
      setWorkerSlot('worker-analyzer', { state: 'idle', currentTask: 'Ожидание данных', gameSlug: null });
    }
  }
}

export async function refreshSingleGame(slug: string): Promise<GameRecord | null> {
  const today = getTodayDateStr();
  appendLog('info', 'Ручное обновление', `Запущено обновление игры ${slug}`);
  try {
    await processSingleGame(slug, 'worker-1', today);
    broadcastSnapshot();
    return getGameBySlug(slug);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    appendLog('error', 'Ручное обновление', `Ошибка при обработке ${slug}: ${msg}`);
    setWorkerSlot('worker-1', { state: 'error', currentTask: `Ошибка: ${slug}`, gameSlug: slug });
    broadcastSnapshot();
    throw err;
  }
}

export async function backfillMissingCovers(): Promise<number> {
  const missing = getGamesWithoutCover();
  if (missing.length === 0) return 0;

  let restored = 0;
  for (const item of missing) {
    try {
      const steamCover = await findSteamFallbackCover(item.title);
      const fallbackUrl = steamCover || item.youtubeThumbnailUrl || '';
      if (fallbackUrl) {
        updateGameCover(item.slug, fallbackUrl);
        restored += 1;
      }
    } catch {
      // ignore individual backfill failure
    }
  }

  if (restored > 0) {
    broadcastEvent('game:updated', { slug: null, title: null, isNew: false });
  }
  return restored;
}

export async function triggerCrawl(
  trigger: 'scheduler' | 'manual' = 'manual',
  batchLimit = BATCH_SIZE
): Promise<{ started: boolean; runId: string | null; message: string }> {
  if (state.status === 'running') {
    return {
      started: false,
      runId: state.currentRunId,
      message: 'Обход уже выполняется. Дождитесь завершения текущей задачи.',
    };
  }

  const runId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  const today = getTodayDateStr();

  state.status = 'running';
  state.currentRunId = runId;
  state.trigger = trigger;
  state.totalInBatch = 0;
  state.processedInBatch = 0;
  state.createdCount = 0;
  state.updatedCount = 0;
  state.errorCount = 0;
  state.currentGameTitle = null;
  state.startedAt = startedAt;

  appendLog(
    'info',
    trigger === 'manual' ? 'Ручной запуск' : 'Планировщик',
    `Старт обхода Metacritic (лимит: до ${batchLimit} игр за проход).`
  );
  broadcastSnapshot();

  // Execute asynchronously so HTTP trigger returns immediately while SSE streams live progress
  void (async () => {
    const runRecord: CrawlRunHistoryItem = {
      id: runId,
      trigger,
      status: 'running',
      sourceLabel: 'Определение источника...',
      startedAt,
      finishedAt: null,
      processedCount: 0,
      createdCount: 0,
      updatedCount: 0,
      errorCount: 0,
    };
    insertWorkerRun(runRecord);

    try {
      const currentProgress = getDailyCrawlProgress(today);
      setWorkerSlot('worker-1', { state: 'busy', currentTask: 'Получение списка игр с Metacritic', gameSlug: null });

      let newReleasesSlugs: string[] = [];
      if (!currentProgress.newReleasesDone) {
        newReleasesSlugs = await fetchNewReleasesSlugs();
        appendLog('info', 'Воркер #1', `Найдено ${newReleasesSlugs.length} игр в разделе New Releases.`);
      }

      const plan = await selectNextCrawlTargets({
        todayDate: today,
        storedDate: currentProgress.crawlDate,
        newReleasesDone: currentProgress.newReleasesDone,
        nextBrowsePage: currentProgress.nextBrowsePage,
        processedSlugsToday: currentProgress.processedSlugsToday,
        newReleasesSlugs,
        fetchBrowsePageSlugs: async (page) => {
          appendLog('info', 'Воркер #1', `Сканирование SEE ALL (Новые), страница ${page}...`);
          return fetchBrowseNewSlugs(page);
        },
        batchLimit,
      });

      state.sourceLabel = plan.sourceLabel;
      state.totalInBatch = plan.selectedSlugs.length;
      runRecord.sourceLabel = plan.sourceLabel;
      insertWorkerRun(runRecord);

      appendLog(
        'info',
        'Планировщик',
        `Отобрано ${plan.selectedSlugs.length} новых для сегодня игр из: ${plan.sourceLabel}`
      );
      broadcastSnapshot();

      const queue = [...plan.selectedSlugs];
      const processedTodaySet = new Set(currentProgress.processedSlugsToday);

      const runWorkerLoop = async (workerId: string) => {
        while (queue.length > 0) {
          const slug = queue.shift();
          if (!slug) break;
          try {
            const outcome = await processSingleGame(slug, workerId, today);
            if (outcome === 'created') state.createdCount += 1;
            else state.updatedCount += 1;
            processedTodaySet.add(slug);
          } catch (err) {
            state.errorCount += 1;
            const msg = err instanceof Error ? err.message : String(err);
            appendLog('error', workerId === 'worker-1' ? 'Воркер #1' : 'Воркер #2', `Ошибка при обработке ${slug}: ${msg}`);
            setWorkerSlot(workerId, { state: 'error', currentTask: `Ошибка: ${slug}`, gameSlug: slug });
          } finally {
            state.processedInBatch += 1;
            runRecord.processedCount = state.processedInBatch;
            runRecord.createdCount = state.createdCount;
            runRecord.updatedCount = state.updatedCount;
            runRecord.errorCount = state.errorCount;
            insertWorkerRun(runRecord);
            broadcastSnapshot();
          }
        }
      };

      const workerIds = ['worker-1', 'worker-2'].slice(0, CONCURRENCY);
      await Promise.all(workerIds.map((wid) => runWorkerLoop(wid)));

      saveDailyCrawlProgress({
        crawlDate: today,
        newReleasesDone: plan.nextNewReleasesDone,
        nextBrowsePage: plan.nextBrowsePage,
        processedTodayCount: processedTodaySet.size,
        processedSlugsToday: [...processedTodaySet],
        lastRunAt: new Date().toISOString(),
      });

      runRecord.status = 'completed';
      runRecord.finishedAt = new Date().toISOString();
      insertWorkerRun(runRecord);

      state.status = 'idle';
      state.currentGameTitle = null;
      for (const w of state.workers) {
        w.state = 'idle';
        w.currentTask = 'Ожидание запуска';
        w.gameSlug = null;
        w.updatedAt = new Date().toISOString();
      }

      appendLog(
        'success',
        'Планировщик',
        `Обход завершён: обработано ${state.processedInBatch} (новых: ${state.createdCount}, обновлено: ${state.updatedCount}, ошибок: ${state.errorCount}).`
      );
      broadcastEvent('run:completed', { runId, processedCount: state.processedInBatch });
      broadcastSnapshot();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      runRecord.status = 'failed';
      runRecord.finishedAt = new Date().toISOString();
      insertWorkerRun(runRecord);

      state.status = 'error';
      state.currentGameTitle = null;
      for (const w of state.workers) {
        if (w.state === 'busy') {
          w.state = 'idle';
          w.currentTask = 'Ожидание запуска';
          w.gameSlug = null;
          w.updatedAt = new Date().toISOString();
        }
      }
      appendLog('error', 'Планировщик', `Критическая ошибка обхода: ${msg}`);
      broadcastSnapshot();
    }
  })();

  return { started: true, runId, message: 'Запущен сбор и анализ игр с Metacritic.' };
}

export function resetTodayProgressAndBroadcast(): void {
  resetDailyCrawlProgress();
  appendLog('info', 'Планировщик', 'Дневной прогресс сброшен: следующий обход начнётся заново с New Releases.');
  broadcastSnapshot();
}

export function startHourlyScheduler(): void {
  if (schedulerTimer) return;
  nextScheduledRunAt = new Date(Date.now() + ONE_HOUR_MS).toISOString();
  schedulerTimer = setInterval(() => {
    nextScheduledRunAt = new Date(Date.now() + ONE_HOUR_MS).toISOString();
    void triggerCrawl('scheduler', BATCH_SIZE);
  }, ONE_HOUR_MS);
}
