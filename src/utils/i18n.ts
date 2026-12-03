import type { UiLocale, WorkerSlotStatus } from '../types.ts';

export interface UiTranslations {
  documentTitle: string;
  navAriaLabel: string;
  navCatalog: string;
  navMonitor: string;
  langSwitcherAriaLabel: string;
  runCrawlBtn: string;
  crawlingBtn: string;
  closeNoticeAriaLabel: string;
  noticeCrawlStarted: string;
  noticeCrawlAlreadyRunning: string;
  noticeTriggerError: string;
  noticeResetSuccess: string;
  noticeResetError: string;
  noticeOpenGameError: string;
  noticeRefreshGameError: string;
  noticeLoadCatalogError: string;
  loadingGameDetail: string;
  retryBtn: string;
  detailLoadErrorTitle: string;
  detailLoadErrorHint: string;
  catalogHeading: string;
  catalogStatsPrefix: string;
  catalogStatsSuffix: string;
  searchLabel: string;
  searchPlaceholder: string;
  platformFilterAriaLabel: string;
  platformAll: string;
  sortLabel: string;
  sortMetascoreDesc: string;
  sortUserscoreDesc: string;
  sortReleaseDesc: string;
  sortUpdatedDesc: string;
  sortTitleAsc: string;
  loadCatalogErrorPrefix: string;
  emptyCatalogTitle: string;
  emptyCatalogDescription: string;
  resetFiltersBtn: string;
  footerLeft: string;
  footerRight: string;
  letsPlayBadge: string;
  platformUnknown: string;
  developerUnknown: string;
  descriptionLoading: string;
  coverAltPrefix: string;
  tierFavorable: string;
  tierMixed: string;
  tierUnfavorable: string;
  tierTbd: string;
  backToCatalog: string;
  refreshDataBtn: string;
  refreshingDataBtn: string;
  openOnMetacritic: string;
  genreUnknown: string;
  releasePrefix: string;
  developerLabel: string;
  publisherLabel: string;
  descriptionMissing: string;
  videoBtnPrefix: string;
  videoBtnFallback: string;
  videoMissing: string;
  scoresByPlatformTitle: string;
  platformsCountSuffix: string;
  tablePlatform: string;
  tableCode: string;
  tableCritics: string;
  tableUsers: string;
  criticSummaryTitle: string;
  userSummaryTitle: string;
  reviewsCountSuffix: string;
  whatPeopleLike: string;
  whatPeopleDislike: string;
  summaryNotePrefix: string;
  youtubeSectionTitle: string;
  watchOnYoutube: string;
  transcriptHeading: string;
  conclusionHeading: string;
  videoDetailsPrefix: string;
  youtubeEmptyNote: string;
  similarGamesTitle: string;
  similarGamesHint: string;
  similarityMatchSuffix: string;
  similarGamesEmpty: string;
  monitorConnecting: string;
  monitorTitle: string;
  sseConnected: string;
  sseReconnecting: string;
  monitorSubtitle: string;
  batchLabel: string;
  batchAriaLabel: string;
  batchOption20: string;
  batchOption5: string;
  resetDayBtn: string;
  forceRunBtn: string;
  forceRunningBtn: string;
  serviceStatusLabel: string;
  serviceStatusRunning: string;
  serviceStatusError: string;
  serviceStatusIdle: string;
  nextRunPrefix: string;
  processedTodayLabel: string;
  gamesCountUnit: string;
  newReleasesLabel: string;
  newReleasesDone: string;
  newReleasesQueued: string;
  seeAllPageShort: string;
  currentBatchLabel: string;
  batchCreatedUnit: string;
  batchUpdatedUnit: string;
  batchErrorsUnit: string;
  totalGamesLabel: string;
  sourcePrefix: string;
  processingPrefix: string;
  fetchingGameList: string;
  lastRunCompleted: string;
  workerBusy: string;
  workerError: string;
  workerIdle: string;
  eventStreamTitle: string;
  logEntriesSuffix: string;
  runHistoryTitle: string;
  historyColTime: string;
  historyColTrigger: string;
  historyColGames: string;
  historyColStatus: string;
  triggerManual: string;
  triggerScheduled: string;
  runStatusRunning: string;
  runStatusDone: string;
  runStatusFailed: string;
  runHistoryEmpty: string;
}

export const UI_TRANSLATIONS: Record<UiLocale, UiTranslations> = {
  ru: {
    documentTitle: 'Metacritic Pulse — Анализатор игр, отзывов и летсплеев',
    navAriaLabel: 'Основная навигация',
    navCatalog: 'Каталог игр',
    navMonitor: 'Мониторинг воркеров',
    langSwitcherAriaLabel: 'Язык интерфейса',
    runCrawlBtn: 'Запустить обход',
    crawlingBtn: 'Идёт обход...',
    closeNoticeAriaLabel: 'Закрыть уведомление',
    noticeCrawlStarted: 'Запущен сбор и анализ игр с Metacritic.',
    noticeCrawlAlreadyRunning: 'Обход уже выполняется. Дождитесь завершения текущей задачи.',
    noticeTriggerError: 'Не удалось запустить воркеры',
    noticeResetSuccess: 'Дневной счётчик сброшен.',
    noticeResetError: 'Ошибка сброса',
    noticeOpenGameError: 'Не удалось открыть карточку игры',
    noticeRefreshGameError: 'Ошибка при обновлении игры',
    noticeLoadCatalogError: 'Ошибка загрузки каталога',
    loadingGameDetail: 'Загрузка полной карточки игры...',
    retryBtn: 'Повторить попытку',
    detailLoadErrorTitle: 'Не удалось загрузить данные игры',
    detailLoadErrorHint: 'Проверьте подключение к серверу и попробуйте загрузить карточку снова.',
    catalogHeading: 'Каталог игр и аналитика отзывов',
    catalogStatsPrefix: 'В базе:',
    catalogStatsSuffix: 'игр · Автообновление каждый час · Фильтрация по платформам и рейтингам',
    searchLabel: 'Поиск по названию игры',
    searchPlaceholder: 'Поиск по названию игры или студии...',
    platformFilterAriaLabel: 'Фильтр по платформам',
    platformAll: 'Все',
    sortLabel: 'Сортировка по рейтингу',
    sortMetascoreDesc: 'Сначала высокий Metascore',
    sortUserscoreDesc: 'Сначала высокий Userscore',
    sortReleaseDesc: 'Сначала новые релизы',
    sortUpdatedDesc: 'Недавно обновлённые',
    sortTitleAsc: 'По названию (А–Я)',
    loadCatalogErrorPrefix: 'Ошибка загрузки игр:',
    emptyCatalogTitle: 'Игры по заданным фильтрам не найдены',
    emptyCatalogDescription:
      'Попробуйте сбросить поиск или выберите другую платформу, либо запустите принудительный сбор новых игр с Metacritic.',
    resetFiltersBtn: 'Сбросить фильтры',
    footerLeft: 'Metacritic Pulse · Автоматический сбор и аналитика игр',
    footerRight: 'Источник данных: Metacritic Games & YouTube',
    letsPlayBadge: 'Летсплей',
    platformUnknown: 'Платформа не указана',
    developerUnknown: 'Разработчик не указан',
    descriptionLoading: 'Описание загружается с Metacritic.',
    coverAltPrefix: 'Обложка игры',
    tierFavorable: 'Высокий рейтинг',
    tierMixed: 'Смешанные отзывы',
    tierUnfavorable: 'Низкий рейтинг',
    tierTbd: 'Ожидает оценок',
    backToCatalog: 'Назад к каталогу',
    refreshDataBtn: 'Обновить данные',
    refreshingDataBtn: 'Обновление...',
    openOnMetacritic: 'Открыть на Metacritic',
    genreUnknown: 'Жанр не указан',
    releasePrefix: 'Релиз:',
    developerLabel: 'Разработчик:',
    publisherLabel: 'Издатель:',
    descriptionMissing: 'Подробное описание игры отсутствует на странице Metacritic.',
    videoBtnPrefix: 'Видео:',
    videoBtnFallback: 'Смотреть видео игры',
    videoMissing: 'Официальное видео на Metacritic не прикреплено',
    scoresByPlatformTitle: 'Оценки по платформам',
    platformsCountSuffix: 'платформ',
    tablePlatform: 'Платформа',
    tableCode: 'Код',
    tableCritics: 'Критики',
    tableUsers: 'Игроки',
    criticSummaryTitle: 'Резюме по отзывам критиков',
    userSummaryTitle: 'Резюме по отзывам пользователей',
    reviewsCountSuffix: 'отзывов',
    whatPeopleLike: 'Что нравится',
    whatPeopleDislike: 'Что не нравится',
    summaryNotePrefix: 'Примечание:',
    youtubeSectionTitle: 'Самый популярный летсплей на YouTube и заключение',
    watchOnYoutube: 'Смотреть ролик на YouTube',
    transcriptHeading: 'Расшифровка рассказа блогера в текст',
    conclusionHeading: 'Итоговое заключение по летсплею',
    videoDetailsPrefix: 'Детали анализа видео:',
    youtubeEmptyNote:
      'Летсплей на YouTube ещё не проанализирован для этой игры. Нажмите «Обновить данные», чтобы запустить поиск и расшифровку ролика.',
    similarGamesTitle: 'Похожие игры в базе сервиса',
    similarGamesHint: 'Нажмите на игру, чтобы открыть её карточку',
    similarityMatchSuffix: 'совп.',
    similarGamesEmpty:
      'В базе пока недостаточно других игр для подбора похожих. Запустите обход, чтобы пополнить каталог.',
    monitorConnecting: 'Подключение к каналу мониторинга воркеров...',
    monitorTitle: 'Мониторинг воркеров',
    sseConnected: 'SSE подключён',
    sseReconnecting: 'Переподключение...',
    monitorSubtitle:
      'Почасовой сбор 20 новых для сегодня игр с Metacritic, анализ отзывов и летсплеев YouTube.',
    batchLabel: 'Пакет:',
    batchAriaLabel: 'Размер пакета игр',
    batchOption20: '20 игр (ТЗ)',
    batchOption5: '5 игр (тест)',
    resetDayBtn: 'Сбросить день',
    forceRunBtn: 'Принудительный запуск',
    forceRunningBtn: 'Выполняется обход...',
    serviceStatusLabel: 'Статус сервиса',
    serviceStatusRunning: 'Идёт обработка',
    serviceStatusError: 'Ошибка обхода',
    serviceStatusIdle: 'Ожидание расписания',
    nextRunPrefix: 'Следующий запуск:',
    processedTodayLabel: 'Обработано сегодня',
    gamesCountUnit: 'игр',
    newReleasesLabel: 'New Releases:',
    newReleasesDone: 'пройден',
    newReleasesQueued: 'в очереди',
    seeAllPageShort: 'SEE ALL стр.',
    currentBatchLabel: 'Текущий пакет',
    batchCreatedUnit: 'новых',
    batchUpdatedUnit: 'обн.',
    batchErrorsUnit: 'ош.',
    totalGamesLabel: 'Всего игр в базе',
    sourcePrefix: 'Источник:',
    processingPrefix: 'Обработка:',
    fetchingGameList: 'загрузка списка игр...',
    lastRunCompleted: 'Последний проход завершён',
    workerBusy: 'В работе',
    workerError: 'Ошибка',
    workerIdle: 'Свободен',
    eventStreamTitle: 'Поток событий воркеров',
    logEntriesSuffix: 'записей',
    runHistoryTitle: 'История запусков',
    historyColTime: 'Время',
    historyColTrigger: 'Тип',
    historyColGames: 'Игр',
    historyColStatus: 'Статус',
    triggerManual: 'Ручной',
    triggerScheduled: 'По расписанию',
    runStatusRunning: 'Выполняется',
    runStatusDone: 'Готово',
    runStatusFailed: 'Сбой',
    runHistoryEmpty:
      'Запусков пока не было. Нажмите «Принудительный запуск» для первого сбора игр.',
  },
  en: {
    documentTitle: "Metacritic Pulse — Game Reviews & Let's Play Analytics",
    navAriaLabel: 'Main navigation',
    navCatalog: 'Game Catalog',
    navMonitor: 'Worker Monitor',
    langSwitcherAriaLabel: 'Interface language',
    runCrawlBtn: 'Run Crawl',
    crawlingBtn: 'Crawling...',
    closeNoticeAriaLabel: 'Close notification',
    noticeCrawlStarted: 'Started collecting and analyzing games from Metacritic.',
    noticeCrawlAlreadyRunning: 'Crawl is already running. Please wait for the current batch to finish.',
    noticeTriggerError: 'Failed to start workers',
    noticeResetSuccess: 'Daily counter has been reset.',
    noticeResetError: 'Reset error',
    noticeOpenGameError: 'Failed to open game card',
    noticeRefreshGameError: 'Failed to refresh game',
    noticeLoadCatalogError: 'Failed to load catalog',
    loadingGameDetail: 'Loading full game card...',
    retryBtn: 'Retry',
    detailLoadErrorTitle: 'Failed to load game details',
    detailLoadErrorHint: 'Check the server connection and try loading this game card again.',
    catalogHeading: 'Game Catalog & Review Analytics',
    catalogStatsPrefix: 'In database:',
    catalogStatsSuffix: 'games · Hourly auto-refresh · Filter by platform & score',
    searchLabel: 'Search by game title',
    searchPlaceholder: 'Search by game title or studio...',
    platformFilterAriaLabel: 'Filter by platform',
    platformAll: 'All',
    sortLabel: 'Sort by rating',
    sortMetascoreDesc: 'Highest Metascore first',
    sortUserscoreDesc: 'Highest Userscore first',
    sortReleaseDesc: 'Newest releases first',
    sortUpdatedDesc: 'Recently updated',
    sortTitleAsc: 'Title (A–Z)',
    loadCatalogErrorPrefix: 'Failed to load games:',
    emptyCatalogTitle: 'No games match the current filters',
    emptyCatalogDescription:
      'Try clearing the search query or selecting another platform, or trigger a manual crawl from Metacritic.',
    resetFiltersBtn: 'Reset Filters',
    footerLeft: 'Metacritic Pulse · Automated game collection & analytics',
    footerRight: 'Data source: Metacritic Games & YouTube',
    letsPlayBadge: "Let's Play",
    platformUnknown: 'Platform not specified',
    developerUnknown: 'Developer unknown',
    descriptionLoading: 'Loading description from Metacritic.',
    coverAltPrefix: 'Cover art for',
    tierFavorable: 'Generally Favorable',
    tierMixed: 'Mixed or Average',
    tierUnfavorable: 'Generally Unfavorable',
    tierTbd: 'Awaiting Scores',
    backToCatalog: 'Back to Catalog',
    refreshDataBtn: 'Refresh Data',
    refreshingDataBtn: 'Refreshing...',
    openOnMetacritic: 'View on Metacritic',
    genreUnknown: 'Genre not specified',
    releasePrefix: 'Release:',
    developerLabel: 'Developer:',
    publisherLabel: 'Publisher:',
    descriptionMissing: 'Detailed game description is missing on the Metacritic page.',
    videoBtnPrefix: 'Video:',
    videoBtnFallback: 'Watch game video',
    videoMissing: 'No official video attached on Metacritic',
    scoresByPlatformTitle: 'Scores by Platform',
    platformsCountSuffix: 'platforms',
    tablePlatform: 'Platform',
    tableCode: 'Code',
    tableCritics: 'Critics',
    tableUsers: 'Users',
    criticSummaryTitle: 'Critic Reviews Summary',
    userSummaryTitle: 'User Reviews Summary',
    reviewsCountSuffix: 'reviews',
    whatPeopleLike: 'What people like',
    whatPeopleDislike: 'What people dislike',
    summaryNotePrefix: 'Note:',
    youtubeSectionTitle: "Top YouTube Let's Play & Conclusion",
    watchOnYoutube: 'Watch on YouTube',
    transcriptHeading: 'Blogger Narration Transcript',
    conclusionHeading: "Let's Play Conclusion",
    videoDetailsPrefix: 'Video analysis details:',
    youtubeEmptyNote:
      "YouTube Let's Play has not been analyzed for this game yet. Click \"Refresh Data\" to search and extract the video.",
    similarGamesTitle: 'Similar Games in Database',
    similarGamesHint: 'Click a game to open its card',
    similarityMatchSuffix: 'match',
    similarGamesEmpty:
      'Not enough other games in the database to suggest similar titles yet. Run a crawl to expand the catalog.',
    monitorConnecting: 'Connecting to worker monitoring stream...',
    monitorTitle: 'Worker Monitor',
    sseConnected: 'SSE connected',
    sseReconnecting: 'Reconnecting...',
    monitorSubtitle:
      "Hourly collection of 20 new-for-today Metacritic games, review analysis, and YouTube Let's Plays.",
    batchLabel: 'Batch:',
    batchAriaLabel: 'Game batch size',
    batchOption20: '20 games (spec)',
    batchOption5: '5 games (test)',
    resetDayBtn: 'Reset Day',
    forceRunBtn: 'Force Run',
    forceRunningBtn: 'Crawling...',
    serviceStatusLabel: 'Service Status',
    serviceStatusRunning: 'Processing',
    serviceStatusError: 'Crawl Error',
    serviceStatusIdle: 'Scheduled Idle',
    nextRunPrefix: 'Next run:',
    processedTodayLabel: 'Processed Today',
    gamesCountUnit: 'games',
    newReleasesLabel: 'New Releases:',
    newReleasesDone: 'done',
    newReleasesQueued: 'queued',
    seeAllPageShort: 'SEE ALL p.',
    currentBatchLabel: 'Current Batch',
    batchCreatedUnit: 'new',
    batchUpdatedUnit: 'upd',
    batchErrorsUnit: 'err',
    totalGamesLabel: 'Total Games in DB',
    sourcePrefix: 'Source:',
    processingPrefix: 'Processing:',
    fetchingGameList: 'fetching game list...',
    lastRunCompleted: 'Last run completed',
    workerBusy: 'Busy',
    workerError: 'Error',
    workerIdle: 'Idle',
    eventStreamTitle: 'Worker Event Stream',
    logEntriesSuffix: 'entries',
    runHistoryTitle: 'Run History',
    historyColTime: 'Time',
    historyColTrigger: 'Trigger',
    historyColGames: 'Games',
    historyColStatus: 'Status',
    triggerManual: 'Manual',
    triggerScheduled: 'Scheduled',
    runStatusRunning: 'Running',
    runStatusDone: 'Done',
    runStatusFailed: 'Failed',
    runHistoryEmpty: 'No runs yet. Click "Force Run" to start the first game collection.',
  },
};

export function formatLocaleTime(iso: string | null, locale: UiLocale): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleTimeString(locale === 'en' ? 'en-US' : 'ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function localizeSourceLabel(sourceLabel: string, locale: UiLocale): string {
  if (locale === 'ru') return sourceLabel;
  if (sourceLabel === 'Определение источника...') return 'Determining source...';
  return sourceLabel.replace(/SEE ALL New · стр\.\s*(\d+)/g, 'SEE ALL New · p. $1');
}

export function localizeWorkerName(workerName: string, locale: UiLocale): string {
  if (locale === 'ru') return workerName;
  if (workerName === 'Воркер #1') return 'Worker #1';
  if (workerName === 'Воркер #2') return 'Worker #2';
  if (workerName === 'Анализатор') return 'Analyzer';
  if (workerName === 'Планировщик') return 'Scheduler';
  if (workerName === 'Ручной запуск') return 'Manual Run';
  if (workerName === 'Ручное обновление') return 'Manual Refresh';
  return workerName;
}

export function localizeWorkerTask(task: string, locale: UiLocale): string {
  if (locale === 'ru') return task;
  if (task === 'Ожидание запуска') return 'Waiting to start';
  if (task === 'Ожидание данных') return 'Waiting for data';
  if (task === 'Готов к следующей задаче') return 'Ready for next task';
  if (task === 'Получение списка игр с Metacritic') return 'Fetching game list from Metacritic';
  if (task.startsWith('Загрузка карточки ')) {
    return `Loading ${task.slice('Загрузка карточки '.length)}`;
  }
  if (task.startsWith('Сбор отзывов: ')) {
    return `Collecting reviews: ${task.slice('Сбор отзывов: '.length)}`;
  }
  if (task.startsWith('Анализ отзывов и YouTube: ')) {
    return `Analyzing reviews & YouTube: ${task.slice('Анализ отзывов и YouTube: '.length)}`;
  }
  if (task.startsWith('Ошибка: ')) {
    return `Error: ${task.slice('Ошибка: '.length)}`;
  }
  return task;
}

export function localizeWorkerSlot(
  worker: WorkerSlotStatus,
  locale: UiLocale
): { name: string; role: string; currentTask: string } {
  if (locale === 'ru') {
    return { name: worker.name, role: worker.role, currentTask: worker.currentTask };
  }
  const roleMap: Record<string, string> = {
    'Metacritic + Отзывы': 'Metacritic + Reviews',
    'Отзывы и летсплеи YouTube': "Reviews & YouTube Let's Plays",
  };
  return {
    name: localizeWorkerName(worker.name, locale),
    role: roleMap[worker.role] ?? worker.role,
    currentTask: localizeWorkerTask(worker.currentTask, locale),
  };
}

export function localizeWorkerLogMessage(message: string, locale: UiLocale): string {
  if (locale === 'ru') return message;

  if (message === 'Сервис запущен. Автоматический сбор настроен с интервалом 1 раз в час.') {
    return 'Service started. Automatic collection is scheduled every hour.';
  }
  if (message === 'Дневной прогресс сброшен: следующий обход начнётся заново с New Releases.') {
    return 'Daily progress reset: next crawl will restart from New Releases.';
  }

  let match = message.match(/^Старт обхода Metacritic \(лимит: до (\d+) игр за проход\)\.$/);
  if (match) {
    return `Starting Metacritic crawl (limit: up to ${match[1]} games per run).`;
  }

  match = message.match(/^Найдено (\d+) игр в разделе New Releases\.$/);
  if (match) {
    return `Found ${match[1]} games in New Releases.`;
  }

  match = message.match(/^Сканирование SEE ALL \(Новые\), страница (\d+)\.\.\.$/);
  if (match) {
    return `Scanning SEE ALL (New), page ${match[1]}...`;
  }

  match = message.match(/^Отобрано (\d+) новых для сегодня игр из: (.+)$/);
  if (match) {
    return `Selected ${match[1]} new-for-today games from: ${localizeSourceLabel(match[2], locale)}`;
  }

  if (message.startsWith('Парсинг Metacritic: ')) {
    return `Parsing Metacritic: ${message.slice('Парсинг Metacritic: '.length)}`;
  }

  match = message.match(/^(Добавлена|Обновлена) игра «(.+)» \(Metascore: ([^,]+), платформ: (\d+)\)$/);
  if (match) {
    const verb = match[1] === 'Добавлена' ? 'Added' : 'Updated';
    return `${verb} "${match[2]}" (Metascore: ${match[3]}, platforms: ${match[4]})`;
  }

  match = message.match(/^Ошибка при обработке ([^:]+): (.+)$/);
  if (match) {
    return `Error processing ${match[1]}: ${match[2]}`;
  }

  match = message.match(
    /^Обход завершён: обработано (\d+) \(новых: (\d+), обновлено: (\d+), ошибок: (\d+)\)\.$/
  );
  if (match) {
    return `Crawl completed: processed ${match[1]} (new: ${match[2]}, updated: ${match[3]}, errors: ${match[4]}).`;
  }

  if (message.startsWith('Критическая ошибка обхода: ')) {
    return `Critical crawl error: ${message.slice('Критическая ошибка обхода: '.length)}`;
  }

  if (message.startsWith('Запущено обновление игры ')) {
    return `Started refreshing game ${message.slice('Запущено обновление игры '.length)}`;
  }

  return message;
}

