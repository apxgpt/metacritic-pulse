import type { UiLocale } from '../types';
import { getScoreTier } from '../utils/gameLogic';
import { UI_TRANSLATIONS } from '../utils/i18n';

interface ScoreBadgeProps {
  score: number | null;
  scale?: 100 | 10;
  label: string;
  compact?: boolean;
  locale?: UiLocale;
}

export function ScoreBadge({ score, scale = 100, label, compact = false, locale = 'ru' }: ScoreBadgeProps) {
  const tier = getScoreTier(score, scale);
  const t = UI_TRANSLATIONS[locale];

  const colorClasses: Record<typeof tier, string> = {
    favorable: 'bg-emerald-600 text-white',
    mixed: 'bg-amber-500 text-slate-950',
    unfavorable: 'bg-red-600 text-white',
    tbd: 'bg-slate-200 text-slate-600',
  };

  const formatted =
    score === null || score === undefined || score <= 0
      ? 'TBD'
      : scale === 10
        ? score.toFixed(1)
        : String(Math.round(score));

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center justify-center min-w-[2.25rem] h-7 px-1.5 rounded-md font-mono text-xs font-semibold tabular-nums ${colorClasses[tier]}`}
        >
          {formatted}
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap">{label}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`inline-flex items-center justify-center w-11 h-11 rounded-lg font-mono text-base font-semibold tabular-nums ${colorClasses[tier]}`}
      >
        {formatted}
      </span>
      <div className="flex flex-col">
        <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">{label}</span>
        <span className="text-xs text-slate-500 whitespace-nowrap">
          {tier === 'favorable'
            ? t.tierFavorable
            : tier === 'mixed'
              ? t.tierMixed
              : tier === 'unfavorable'
                ? t.tierUnfavorable
                : t.tierTbd}
        </span>
      </div>
    </div>
  );
}
