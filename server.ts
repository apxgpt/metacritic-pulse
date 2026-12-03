import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getAllGames, getGameBySlug, getTotalGamesCount } from './server/db.ts';
import { fetchProxiedImage } from './server/imageProxy.ts';
import {
  backfillMissingCovers,
  getWorkerSnapshot,
  refreshSingleGame,
  registerSseClient,
  resetTodayProgressAndBroadcast,
  startHourlyScheduler,
  triggerCrawl,
} from './server/worker.ts';
import { filterAndSortGames, findSimilarGames } from './src/utils/gameLogic.ts';
import type { GameDetailResponse, SortOption } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  startHourlyScheduler();
  if (getTotalGamesCount() === 0) {
    void triggerCrawl('scheduler', 20);
  } else {
    void backfillMissingCovers().catch((err) => {
      console.warn('Background cover backfill warning:', err);
    });
  }

  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/image-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }
    try {
      const { buffer, contentType } = await fetchProxiedImage(rawUrl);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(404).end();
    }
  });

  app.get('/api/games', (req, res) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : '';
      const platform = typeof req.query.platform === 'string' ? req.query.platform : 'all';
      const sortBy = (typeof req.query.sortBy === 'string' ? req.query.sortBy : 'metascore_desc') as SortOption;

      const allGames = getAllGames();
      const filtered = filterAndSortGames(allGames, { search, platform, sortBy });

      // Compute distinct platform counters across all games in DB
      const platformCounts = new Map<string, { shortCode: string; label: string; count: number }>();
      for (const game of allGames) {
        const seenForGame = new Set<string>();
        for (const p of game.platforms) {
          if (seenForGame.has(p.shortCode)) continue;
          seenForGame.add(p.shortCode);
          const cur = platformCounts.get(p.shortCode) ?? {
            shortCode: p.shortCode,
            label: p.name === 'Nintendo Switch 2' ? 'NS2' : p.name === 'PlayStation 5' ? 'PS5' : p.name,
            count: 0,
          };
          cur.count += 1;
          platformCounts.set(p.shortCode, cur);
        }
      }

      const platforms = [...platformCounts.values()].sort((a, b) => b.count - a.count);

      // Strip large embedding vectors from list payload
      const slimGames = filtered.map(({ embedding: _emb, ...rest }) => rest);

      res.json({
        total: allGames.length,
        filteredTotal: slimGames.length,
        platforms,
        games: slimGames,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/games/:slug', (req, res) => {
    try {
      const slug = String(req.params.slug || '').trim();
      const game = getGameBySlug(slug);
      if (!game) {
        res.status(404).json({ error: 'Игра не найдена в базе сервиса.' });
        return;
      }

      const allGames = getAllGames();
      const similarGames = findSimilarGames(game, allGames, 4);
      const { embedding: _emb, ...cleanGame } = game;
      const response: GameDetailResponse = {
        ...cleanGame,
        embedding: null,
        similarGames,
      };

      res.json(response);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/games/:slug/refresh', async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!slug) {
      res.status(400).json({ error: 'Не указан идентификатор игры.' });
      return;
    }
    try {
      const updated = await refreshSingleGame(slug);
      if (!updated) {
        res.status(404).json({ error: 'Не удалось обновить игру.' });
        return;
      }
      const allGames = getAllGames();
      const similarGames = findSimilarGames(updated, allGames, 4);
      res.json({ ...updated, embedding: null, similarGames });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/worker/status', (_req, res) => {
    res.json(getWorkerSnapshot());
  });

  app.get('/api/worker/stream', (req, res) => {
    registerSseClient(res);
  });

  app.post('/api/worker/trigger', async (req, res) => {
    const requestedBatch = Number(req.body?.batchSize);
    const batchSize =
      Number.isFinite(requestedBatch) && requestedBatch >= 1 && requestedBatch <= 20
        ? Math.round(requestedBatch)
        : 20;
    const result = await triggerCrawl('manual', batchSize);
    res.status(result.started ? 202 : 200).json(result);
  });

  app.post('/api/worker/reset-today', (_req, res) => {
    resetTodayProgressAndBroadcast();
    res.json({ ok: true, snapshot: getWorkerSnapshot() });
  });

  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Metacritic Pulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
