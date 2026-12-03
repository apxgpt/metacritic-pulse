import { Play } from 'lucide-react';
import type { GameRecord, UiLocale } from '../types';
import { UI_TRANSLATIONS } from '../utils/i18n';
import { GameCover } from './GameCover';
import { ScoreBadge } from './ScoreBadge';

interface GameCardProps {
  game: GameRecord;
  locale: UiLocale;
  onSelect: (slug: string) => void;
}

export function GameCard({ game, locale, onSelect }: GameCardProps) {
  const t = UI_TRANSLATIONS[locale];
  const platformCodes = game.platforms
    .slice(0, 4)
    .map((p) => p.shortCode.toUpperCase())
    .join(' · ');

  return (
    <button
      type="button"
      onClick={() => onSelect(game.slug)}
      className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors flex flex-col h-full cursor-pointer"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
        <GameCover
          src={game.coverUrl}
          title={game.title}
          locale={locale}
          className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
        />
        {game.youtubeLetsPlay && (
          <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 bg-slate-950/85 text-white text-[11px] font-medium px-2 py-1 rounded-md">
            <Play className="w-3 h-3" aria-hidden="true" />
            <span>{t.letsPlayBadge}</span>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 truncate">
            <span>{platformCodes || t.platformUnknown}</span>
            {game.releaseDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{game.releaseDate}</span>
              </>
            )}
          </div>

          <h2 className="text-base font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
            {game.title}
          </h2>

          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {game.developer || t.developerUnknown}
          </p>

          <p className="text-sm text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
            {game.description || t.descriptionLoading}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <ScoreBadge score={game.bestMetascore} scale={100} label="Metascore" compact locale={locale} />
          <ScoreBadge score={game.bestUserscore} scale={10} label="Userscore" compact locale={locale} />
        </div>
      </div>
    </button>
  );
}
