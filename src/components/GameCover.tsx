import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { UiLocale } from '../types';
import { UI_TRANSLATIONS } from '../utils/i18n';

interface GameCoverProps {
  src: string;
  title: string;
  locale?: UiLocale;
  className?: string;
}

type LoadStage = 'proxy' | 'direct' | 'failed';

export function buildCoverImageSrc(rawSrc: string, stage: LoadStage): string {
  const trimmed = rawSrc.trim();
  if (!trimmed || stage === 'failed') return '';
  if (stage === 'proxy' && /^https?:\/\//i.test(trimmed)) {
    return `/api/image-proxy?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

export function GameCover({ src, title, locale = 'ru', className = '' }: GameCoverProps) {
  const trimmedSrc = (src || '').trim();
  const [stage, setStage] = useState<LoadStage>(trimmedSrc ? 'proxy' : 'failed');
  const t = UI_TRANSLATIONS[locale];

  useEffect(() => {
    setStage(trimmedSrc ? 'proxy' : 'failed');
  }, [trimmedSrc]);

  const resolvedSrc = buildCoverImageSrc(trimmedSrc, stage);

  if (!resolvedSrc || stage === 'failed') {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-slate-200 p-4 text-center overflow-hidden ${className}`}
      >
        <Gamepad2 className="w-8 h-8 text-slate-400 mb-2 shrink-0" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-300 line-clamp-2 leading-snug">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={`${t.coverAltPrefix} ${title}`}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => {
        setStage((prev) => (prev === 'proxy' ? 'direct' : 'failed'));
      }}
      className={`object-cover bg-slate-900 ${className}`}
    />
  );
}
