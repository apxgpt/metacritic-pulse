import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, Play, Search, X } from 'lucide-react';
import { GameCard } from './components/GameCard';
import { GameDetailView } from './components/GameDetailView';
import { WorkerMonitorView } from './components/WorkerMonitorView';
import type { GameDetailResponse, GameRecord, SortOption, UiLocale, WorkerStateSnapshot } from './types';
import { UI_TRANSLATIONS } from './utils/i18n';
import {
  loadUserUiState,
  recordVisitedSlug,
  saveUserUiState,
  type ActiveTab,
} from './utils/userState';

interface PlatformFacet {
  shortCode: string;
  label: string;
  count: number;
}

export default function App() {
  const [initialState] = useState(() => loadUserUiState());
  const [locale, setLocale] = useState<UiLocale>(initialState.locale);
  const t = UI_TRANSLATIONS[locale];
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialState.activeTab);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [totalGames, setTotalGames] = useState<number>(0);
  const [platforms, setPlatforms] = useState<PlatformFacet[]>([]);
  const [loadingGames, setLoadingGames] = useState<boolean>(true);
  const [gamesError, setGamesError] = useState<string | null>(null);

  const [search, setSearch] = useState<string>(initialState.search);
  const [platformFilter, setPlatformFilter] = useState<string>(initialState.platformFilter);
  const [sortBy, setSortBy] = useState<SortOption>(initialState.sortBy);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialState.selectedSlug);
  const [selectedDetail, setSelectedDetail] = useState<GameDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(Boolean(initialState.selectedSlug));
  const [detailError, setDetailError] = useState<string | null>(null);
  const [refreshingDetail, setRefreshingDetail] = useState<boolean>(false);
  const [batchSize, setBatchSize] = useState<number>(initialState.batchSize);
  const [recentSlugs, setRecentSlugs] = useState<string[]>(initialState.recentSlugs);

  const [workerSnapshot, setWorkerSnapshot] = useState<WorkerStateSnapshot | null>(null);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const pendingScrollRestoreRef = useRef<number>(initialState.scrollY);
  const gamesAbortRef = useRef<AbortController | null>(null);
  const activeDetailSlugRef = useRef<string | null>(initialState.selectedSlug);

  const loadGames = useCallback(async () => {
    gamesAbortRef.current?.abort();
    const controller = new AbortController();
    gamesAbortRef.current = controller;

    try {
      setGamesError(null);
      const params = new URLSearchParams({
        search,
        platform: platformFilter,
        sortBy,
      });
      const res = await fetch(`/api/games?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        total: number;
        platforms: PlatformFacet[];
        games: GameRecord[];
      };
      if (controller.signal.aborted) return;
      setGames(data.games);
      setTotalGames(data.total);
      setPlatforms(data.platforms);
      setLoadingGames(false);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setGamesError(err instanceof Error ? err.message : t.noticeLoadCatalogError);
      setLoadingGames(false);
    }
  }, [search, platformFilter, sortBy, t.noticeLoadCatalogError]);

  const loadGamesRef = useRef(loadGames);
  useEffect(() => {
    loadGamesRef.current = loadGames;
  }, [loadGames]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadGames();
    }, 120);
    return () => {
      clearTimeout(timer);
    };
  }, [loadGames]);

  useEffect(() => {
    return () => {
      gamesAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.documentTitle;
  }, [locale, t.documentTitle]);

  // Persist core user preferences whenever they change
  useEffect(() => {
    saveUserUiState({
      locale,
      activeTab,
      search,
      platformFilter,
      sortBy,
      selectedSlug,
      batchSize,
      recentSlugs,
    });
  }, [locale, activeTab, search, platformFilter, sortBy, selectedSlug, batchSize, recentSlugs]);

  // Persist scroll position locally and restore it once after initial hydration
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const persistScroll = () => {
      saveUserUiState({ scrollY: window.scrollY });
    };
    const onScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(persistScroll, 150);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('beforeunload', persistScroll);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('beforeunload', persistScroll);
    };
  }, []);

  const openGameDetail = useCallback(async (slug: string, options?: { preserveScroll?: boolean }) => {
    activeDetailSlugRef.current = slug;
    setSelectedSlug(slug);
    setActiveTab('catalog');
    setRecentSlugs((prev) => recordVisitedSlug(prev, slug));
    setDetailError(null);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(slug)}`);
      if (activeDetailSlugRef.current !== slug) return;
      if (!res.ok) {
        if (res.status === 404) {
          setSelectedSlug(null);
          setSelectedDetail(null);
          setDetailError(null);
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as GameDetailResponse;
      if (activeDetailSlugRef.current !== slug) return;
      setSelectedDetail(data);
      if (!options?.preserveScroll) {
        pendingScrollRestoreRef.current = 0;
        saveUserUiState({ scrollY: 0 });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      if (activeDetailSlugRef.current !== slug) return;
      const msg = err instanceof Error ? err.message : t.noticeOpenGameError;
      setDetailError(msg);
      setNotice(msg);
    } finally {
      if (activeDetailSlugRef.current === slug) {
        setLoadingDetail(false);
      }
    }
  }, [t.noticeOpenGameError]);

  // Re-hydrate previously opened game card on page reload
  useEffect(() => {
    if (initialState.activeTab === 'catalog' && initialState.selectedSlug) {
      void openGameDetail(initialState.selectedSlug, { preserveScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore saved scroll offset once initial data finishes rendering
  useEffect(() => {
    const targetY = pendingScrollRestoreRef.current;
    if (targetY <= 0) return;
    const isMonitorReady = activeTab === 'monitor' && workerSnapshot !== null;
    const isDetailReady = activeTab === 'catalog' && selectedSlug !== null && !loadingDetail && selectedDetail !== null;
    const isCatalogReady = activeTab === 'catalog' && selectedSlug === null && !loadingGames;
    if (isMonitorReady || isDetailReady || isCatalogReady) {
      pendingScrollRestoreRef.current = 0;
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    }
  }, [activeTab, workerSnapshot, selectedSlug, loadingDetail, selectedDetail, loadingGames]);

  const handleRefreshSingleGame = useCallback(
    async (slug: string) => {
      setRefreshingDetail(true);
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(slug)}/refresh`, {
          method: 'POST',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const updated = (await res.json()) as GameDetailResponse;
        setSelectedDetail(updated);
        void loadGames();
      } catch (err) {
        setNotice(err instanceof Error ? err.message : t.noticeRefreshGameError);
      } finally {
        setRefreshingDetail(false);
      }
    },
    [loadGames, t.noticeRefreshGameError]
  );

  // Connect to Server-Sent Events for real-time worker telemetry + baseline HTTP snapshot
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let closed = false;
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackPollTimer: ReturnType<typeof setInterval> | null = null;

    const scheduleCatalogRefresh = () => {
      if (refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        if (!closed) void loadGamesRef.current();
      }, 1000);
    };

    const fetchBaselineStatus = async () => {
      try {
        const res = await fetch('/api/worker/status');
        if (!res.ok || closed) return;
        const snap = (await res.json()) as WorkerStateSnapshot;
        if (!closed) setWorkerSnapshot(snap);
      } catch {
        // ignore transient polling failure
      }
    };

    void fetchBaselineStatus();

    const connect = () => {
      eventSource = new EventSource('/api/worker/stream');
      eventSource.onopen = () => {
        if (!closed) setSseConnected(true);
      };
      eventSource.addEventListener('snapshot', (e) => {
        try {
          const snap = JSON.parse((e as MessageEvent).data) as WorkerStateSnapshot;
          if (!closed) setWorkerSnapshot(snap);
        } catch {
          // ignore malformed chunk
        }
      });
      eventSource.addEventListener('game:updated', scheduleCatalogRefresh);
      eventSource.addEventListener('run:completed', scheduleCatalogRefresh);
      eventSource.onerror = () => {
        if (!closed) setSseConnected(false);
      };
    };

    connect();
    fallbackPollTimer = setInterval(() => {
      if (!closed && (!eventSource || eventSource.readyState !== EventSource.OPEN)) {
        void fetchBaselineStatus();
      }
    }, 5000);

    return () => {
      closed = true;
      if (refreshTimer) clearTimeout(refreshTimer);
      if (fallbackPollTimer) clearInterval(fallbackPollTimer);
      eventSource?.close();
    };
  }, []);

  const handleTriggerCrawl = useCallback(
    async (size = 20) => {
      try {
        const res = await fetch('/api/worker/trigger', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ batchSize: size }),
        });
        const data = (await res.json()) as { started: boolean; message: string };
        setNotice(data.started ? t.noticeCrawlStarted : t.noticeCrawlAlreadyRunning);
        setActiveTab('monitor');
        setSelectedSlug(null);
      } catch (err) {
        setNotice(err instanceof Error ? err.message : t.noticeTriggerError);
      }
    },
    [t.noticeCrawlAlreadyRunning, t.noticeCrawlStarted, t.noticeTriggerError]
  );

  const handleResetToday = useCallback(async () => {
    try {
      const res = await fetch('/api/worker/reset-today', { method: 'POST' });
      const data = (await res.json()) as { snapshot: WorkerStateSnapshot };
      setWorkerSnapshot(data.snapshot);
      setNotice(t.noticeResetSuccess);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : t.noticeResetError);
    }
  }, [t.noticeResetError, t.noticeResetSuccess]);

  const isCrawlRunning = workerSnapshot?.status === 'running';

  const topPlatforms = useMemo(() => platforms.slice(0, 6), [platforms]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Responsive Top Bar: 2-row ergonomic header on mobile, 3-zone single row on md+ */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-3 gap-y-0 md:gap-8">
          <div className="h-14 md:h-auto flex items-center justify-between w-full md:w-auto md:contents">
            <button
              type="button"
              onClick={() => {
                setActiveTab('catalog');
                setSelectedSlug(null);
                saveUserUiState({ scrollY: 0 });
              }}
              className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Metacritic Pulse
            </button>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0 md:order-3">
              <div
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200 shrink-0"
                role="group"
                aria-label={t.langSwitcherAriaLabel}
              >
                <button
                  type="button"
                  onClick={() => setLocale('ru')}
                  aria-pressed={locale === 'ru'}
                  className={`px-2 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    locale === 'ru'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  RU
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  aria-pressed={locale === 'en'}
                  className={`px-2 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    locale === 'en'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleTriggerCrawl(batchSize)}
                disabled={isCrawlRunning}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isCrawlRunning ? t.crawlingBtn : t.runCrawlBtn}</span>
              </button>
            </div>
          </div>

          <nav
            className="w-full md:w-auto grid grid-cols-2 md:flex md:items-center md:gap-6 text-xs sm:text-sm font-medium border-t border-slate-100 md:border-t-0 md:order-2"
            aria-label={t.navAriaLabel}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTab('catalog');
                setSelectedSlug(null);
                saveUserUiState({ scrollY: 0 });
              }}
              className={`py-2.5 md:py-1 text-center md:text-left border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'catalog'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.navCatalog}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('monitor');
                setSelectedSlug(null);
                saveUserUiState({ scrollY: 0 });
              }}
              className={`py-2.5 md:py-1 text-center md:text-left border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'monitor'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.navMonitor}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-8">
        {notice && (
          <div className="mb-6 flex items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label={t.closeNoticeAriaLabel}
              className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {activeTab === 'monitor' ? (
          <WorkerMonitorView
            snapshot={workerSnapshot}
            sseConnected={sseConnected}
            locale={locale}
            batchSize={batchSize}
            onBatchSizeChange={setBatchSize}
            onTriggerCrawl={(size) => void handleTriggerCrawl(size)}
            onResetToday={() => void handleResetToday()}
          />
        ) : selectedSlug ? (
          loadingDetail ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-sm text-slate-500">
              {t.loadingGameDetail}
            </div>
          ) : selectedDetail ? (
            <GameDetailView
              game={selectedDetail}
              locale={locale}
              refreshing={refreshingDetail}
              onBack={() => {
                activeDetailSlugRef.current = null;
                setSelectedSlug(null);
                setSelectedDetail(null);
                setDetailError(null);
                saveUserUiState({ scrollY: 0 });
              }}
              onSelectGame={(slug) => void openGameDetail(slug)}
              onRefreshGame={(slug) => void handleRefreshSingleGame(slug)}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.detailLoadErrorTitle}</h2>
                <p className="text-sm text-slate-500 mt-1">
                  {detailError ? `${t.detailLoadErrorHint} (${detailError})` : t.detailLoadErrorHint}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void openGameDetail(selectedSlug)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                  {t.retryBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    activeDetailSlugRef.current = null;
                    setSelectedSlug(null);
                    setSelectedDetail(null);
                    setDetailError(null);
                    saveUserUiState({ scrollY: 0 });
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.backToCatalog}
                </button>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-6">
            {/* Catalog Hero & Filter Toolbar */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  {t.catalogHeading}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {t.catalogStatsPrefix}{' '}
                  <span className="font-mono font-semibold tabular-nums text-slate-800">{totalGames}</span>{' '}
                  {t.catalogStatsSuffix}
                </p>
              </div>
            </div>

            {/* Search, Platform Filter & Sort Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
              <div className="relative flex-1 w-full lg:max-w-md">
                <label htmlFor="game-search" className="sr-only">
                  {t.searchLabel}
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="game-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full lg:w-auto">
                {/* Interactive Platform Filter Tabs */}
                <div
                  className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto"
                  role="group"
                  aria-label={t.platformFilterAriaLabel}
                >
                  <button
                    type="button"
                    onClick={() => setPlatformFilter('all')}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      platformFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.platformAll}
                  </button>
                  {topPlatforms.map((plat) => (
                    <button
                      key={plat.shortCode}
                      type="button"
                      onClick={() => setPlatformFilter(plat.shortCode)}
                      className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        platformFilter === plat.shortCode
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {plat.shortCode.toUpperCase()}
                    </button>
                  ))}
                </div>

                {/* Sort Select */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <label htmlFor="sort-select" className="sr-only">
                    {t.sortLabel}
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="w-full sm:w-auto px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                  >
                    <option value="metascore_desc">{t.sortMetascoreDesc}</option>
                    <option value="userscore_desc">{t.sortUserscoreDesc}</option>
                    <option value="release_desc">{t.sortReleaseDesc}</option>
                    <option value="updated_desc">{t.sortUpdatedDesc}</option>
                    <option value="title_asc">{t.sortTitleAsc}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Catalog Grid */}
            {gamesError ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-700">
                <span>
                  {t.loadCatalogErrorPrefix} {gamesError}
                </span>
                <button
                  type="button"
                  onClick={() => void loadGames()}
                  className="self-start sm:self-auto px-3.5 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-100 cursor-pointer shrink-0"
                >
                  {t.retryBtn}
                </button>
              </div>
            ) : loadingGames ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : games.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                <p className="text-base font-semibold text-slate-900">{t.emptyCatalogTitle}</p>
                <p className="text-sm text-slate-500">{t.emptyCatalogDescription}</p>
                <div className="pt-2 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPlatformFilter('all');
                    }}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    {t.resetFiltersBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTriggerCrawl(20)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                  >
                    {t.runCrawlBtn}
                  </button>
                </div>
              </div>
            ) : (
              <div
                data-testid="games-grid"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {games.map((game) => (
                  <GameCard
                    key={game.slug}
                    game={game}
                    locale={locale}
                    onSelect={(slug) => void openGameDetail(slug)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 mt-8 sm:mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-slate-500">
          <span>{t.footerLeft}</span>
          <span>{t.footerRight}</span>
        </div>
      </footer>
    </div>
  );
}
