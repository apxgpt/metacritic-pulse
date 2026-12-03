import { ArrowLeft, ExternalLink, RefreshCw, ThumbsDown, ThumbsUp, Video, Youtube } from 'lucide-react';
import type { GameDetailResponse, ReviewSummary, UiLocale } from '../types';
import { UI_TRANSLATIONS, type UiTranslations } from '../utils/i18n';
import { GameCover } from './GameCover';
import { ScoreBadge } from './ScoreBadge';

interface GameDetailViewProps {
  game: GameDetailResponse;
  locale: UiLocale;
  refreshing: boolean;
  onBack: () => void;
  onSelectGame: (slug: string) => void;
  onRefreshGame: (slug: string) => void;
}

function ReviewSummaryColumn({
  title,
  summary,
  t,
}: {
  title: string;
  summary: ReviewSummary;
  t: UiTranslations;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-100">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <span className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
          {summary.reviewCountAnalyzed} {t.reviewsCountSuffix}
        </span>
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">{summary.verdict}</p>

      {summary.likes.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-2">
            <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.whatPeopleLike}</span>
          </div>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {summary.likes.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-600 font-mono text-xs mt-1">+</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.dislikes.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 mb-2">
            <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.whatPeopleDislike}</span>
          </div>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {summary.dislikes.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-red-600 font-mono text-xs mt-1">−</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.error && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {t.summaryNotePrefix} {summary.error}
        </p>
      )}
    </section>
  );
}

export function GameDetailView({
  game,
  locale,
  refreshing,
  onBack,
  onSelectGame,
  onRefreshGame,
}: GameDetailViewProps) {
  const t = UI_TRANSLATIONS[locale];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap self-start"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.backToCatalog}</span>
        </button>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onRefreshGame(game.slug)}
            disabled={refreshing}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{refreshing ? t.refreshingDataBtn : t.refreshDataBtn}</span>
          </button>

          <a
            href={game.metacriticUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.openOnMetacritic}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Hero Info Block */}
      <article className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 bg-slate-900 aspect-[16/9] lg:aspect-auto lg:min-h-[260px]">
            <GameCover
              src={game.coverUrl}
              title={game.title}
              locale={locale}
              className="w-full h-full lg:min-h-[260px]"
            />
          </div>

          <div className="lg:col-span-7 p-4 sm:p-6 lg:p-8 flex flex-col justify-between gap-5 sm:gap-6 min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                <span>{game.genres.join(', ') || t.genreUnknown}</span>
                {game.releaseDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {t.releasePrefix} {game.releaseDate}
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance break-words">
                {game.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 mt-3 text-sm text-slate-600">
                <div>
                  <span className="text-slate-400">{t.developerLabel} </span>
                  <span className="font-medium text-slate-800">{game.developer || t.developerUnknown}</span>
                </div>
                {game.publisher && game.publisher !== 'Не указан' && (
                  <div>
                    <span className="text-slate-400">{t.publisherLabel} </span>
                    <span className="font-medium text-slate-800">{game.publisher}</span>
                  </div>
                )}
              </div>

              <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed max-w-3xl break-words">
                {game.description || t.descriptionMissing}
              </p>
            </div>

            <div className="pt-4 sm:pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 sm:gap-6">
              <div className="flex flex-wrap items-center gap-5 sm:gap-6">
                <ScoreBadge score={game.bestMetascore} scale={100} label="Metascore" locale={locale} />
                <ScoreBadge score={game.bestUserscore} scale={10} label="Userscore" locale={locale} />
              </div>

              {game.videoUrl ? (
                <a
                  href={game.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors max-w-full min-w-0"
                >
                  <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {game.videoTitle ? `${t.videoBtnPrefix} ${game.videoTitle}` : t.videoBtnFallback}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">{t.videoMissing}</span>
              )}
            </div>
          </div>
        </div>
      </article>

      {/* Platforms & Scores: Mobile Cards + Desktop Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">{t.scoresByPlatformTitle}</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {game.platforms.length} {t.platformsCountSuffix}
          </span>
        </div>

        {/* Mobile Platform Cards */}
        <div className="sm:hidden divide-y divide-slate-100">
          {game.platforms.map((plat) => (
            <div key={plat.slug} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{plat.name}</div>
                <div className="text-[11px] font-mono text-slate-500 uppercase">{plat.shortCode}</div>
              </div>
              <div className="flex items-center gap-4 shrink-0 text-right">
                <div>
                  <div className="text-[11px] text-slate-400">Metascore</div>
                  <div className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                    {plat.metascore !== null ? plat.metascore : '—'}
                    <span className="text-[11px] font-normal text-slate-400 ml-1">({plat.criticCount})</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Userscore</div>
                  <div className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                    {plat.userscore !== null ? plat.userscore.toFixed(1) : '—'}
                    <span className="text-[11px] font-normal text-slate-400 ml-1">({plat.userCount})</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-6">{t.tablePlatform}</th>
                <th className="py-2.5 px-4">{t.tableCode}</th>
                <th className="py-2.5 px-4 text-right">Metascore</th>
                <th className="py-2.5 px-4 text-right">{t.tableCritics}</th>
                <th className="py-2.5 px-4 text-right">Userscore</th>
                <th className="py-2.5 px-6 text-right">{t.tableUsers}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {game.platforms.map((plat) => (
                <tr key={plat.slug} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-6 font-medium text-slate-900">{plat.name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 uppercase">{plat.shortCode}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {plat.metascore !== null ? plat.metascore : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-500">
                    {plat.criticCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {plat.userscore !== null ? plat.userscore.toFixed(1) : '—'}
                  </td>
                  <td className="py-3 px-6 text-right font-mono text-xs tabular-nums text-slate-500">
                    {plat.userCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Review Summaries: Critics vs Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReviewSummaryColumn title={t.criticSummaryTitle} summary={game.criticSummary} t={t} />
        <ReviewSummaryColumn title={t.userSummaryTitle} summary={game.userSummary} t={t} />
      </div>

      {/* YouTube Let's Play Transcript & Conclusion */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <Youtube className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">{t.youtubeSectionTitle}</h2>
          </div>
          {game.youtubeLetsPlay && (
            <a
              href={game.youtubeLetsPlay.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap"
            >
              <span>{t.watchOnYoutube}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {game.youtubeLetsPlay ? (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-4 space-y-3 min-w-0">
              <a
                href={game.youtubeLetsPlay.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-video"
              >
                <GameCover
                  src={game.youtubeLetsPlay.thumbnailUrl}
                  title={game.youtubeLetsPlay.title}
                  locale={locale}
                  className="w-full h-full"
                />
              </a>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 leading-snug break-words">
                  {game.youtubeLetsPlay.title}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>{game.youtubeLetsPlay.channelName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{game.youtubeLetsPlay.viewCountText}</span>
                  {game.youtubeLetsPlay.durationText && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{game.youtubeLetsPlay.durationText}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5 min-w-0">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">{t.transcriptHeading}</h4>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                  {game.youtubeLetsPlay.transcriptText}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-900 mb-1.5">{t.conclusionHeading}</h4>
                <p className="text-sm text-slate-800 leading-relaxed font-medium break-words">
                  {game.youtubeLetsPlay.conclusion}
                </p>
              </div>

              {game.youtubeLetsPlay.error && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 break-words">
                  {t.videoDetailsPrefix} {game.youtubeLetsPlay.error}
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">{t.youtubeEmptyNote}</p>
        )}
      </section>

      {/* Similar Games from DB */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">{t.similarGamesTitle}</h2>
          <span className="text-xs text-slate-500">{t.similarGamesHint}</span>
        </div>

        {game.similarGames.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {game.similarGames.map((sim) => (
              <button
                key={sim.slug}
                type="button"
                onClick={() => onSelectGame(sim.slug)}
                className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors flex flex-col cursor-pointer"
              >
                <div className="aspect-[16/9] w-full bg-slate-900 overflow-hidden">
                  <GameCover src={sim.coverUrl} title={sim.title} locale={locale} className="w-full h-full" />
                </div>
                <div className="p-3.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">{sim.platforms.slice(0, 3).join(' · ').toUpperCase()}</span>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      {Math.round(sim.similarityScore * 100)}% {t.similarityMatchSuffix}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-1">
                    {sim.title}
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                    <span className="truncate">{sim.developer}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-800 shrink-0">
                      {sim.bestMetascore !== null ? `MS ${sim.bestMetascore}` : 'TBD'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 bg-white border border-slate-200 rounded-xl p-6">
            {t.similarGamesEmpty}
          </p>
        )}
      </section>
    </div>
  );
}
