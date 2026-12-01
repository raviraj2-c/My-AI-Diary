import React from 'react';
import { useTranslation } from 'react-i18next';
import { StorybookExport } from '../../types';
import { Sparkles, Heart, Compass, Search, Sun, type LucideIcon } from 'lucide-react';

interface StoryCoverProps {
  theme: StorybookExport['theme'];
  title: string;
  protagonist?: string;
  timeframe?: { start: Date; end: Date };
  size?: 'sm' | 'md' | 'lg' | 'full';
  className?: string;
}

const themeStyles: Record<
  StorybookExport['theme'],
  {
    coverClass: string;
    borderClass: string;
    spineClass: string;
    badgeClass: string;
    Icon: LucideIcon;
    pattern: 'solid' | 'dots' | 'grid' | 'lines' | 'frame';
  }
> = {
  romantic: {
    coverClass: 'bg-accent text-on-accent',
    borderClass: 'border-ink',
    spineClass: 'bg-ink',
    badgeClass: 'bg-surface text-ink border border-ink',
    Icon: Heart,
    pattern: 'dots',
  },
  dramatic: {
    coverClass: 'bg-ink text-white',
    borderClass: 'border-ink',
    spineClass: 'bg-accent',
    badgeClass: 'bg-accent text-on-accent border border-ink',
    Icon: Sparkles,
    pattern: 'frame',
  },
  adventure: {
    coverClass: 'bg-surface text-text',
    borderClass: 'border-text',
    spineClass: 'bg-accent',
    badgeClass: 'bg-accent text-on-accent border border-ink',
    Icon: Compass,
    pattern: 'lines',
  },
  mystery: {
    coverClass: 'bg-ink text-white',
    borderClass: 'border-accent',
    spineClass: 'bg-surface',
    badgeClass: 'bg-surface text-ink border border-ink',
    Icon: Search,
    pattern: 'grid',
  },
  comedy: {
    coverClass: 'bg-accent-tint text-text',
    borderClass: 'border-text',
    spineClass: 'bg-ink',
    badgeClass: 'bg-accent text-on-accent border border-ink',
    Icon: Sun,
    pattern: 'solid',
  },
};

export const StoryCover: React.FC<StoryCoverProps> = ({
  theme,
  title,
  protagonist,
  timeframe,
  size = 'md',
  className = '',
}) => {
  const { t } = useTranslation();
  const current = themeStyles[theme] || themeStyles.dramatic;
  const ThemeIcon = current.Icon;

  const sizeClasses = {
    sm: 'w-full aspect-[3/4] p-3 text-center',
    md: 'w-full aspect-[3/4.2] p-5 text-center',
    lg: 'w-72 aspect-[3/4.4] p-6 text-center',
    full: 'max-w-md w-full aspect-[3/4.5] p-8 text-center',
  }[size];

  const formatDate = (d: Date) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  return (
    <div
      className={`relative select-none overflow-hidden rounded-card border ${current.coverClass} ${current.borderClass} flex flex-col justify-between items-center ${sizeClasses} ${className}`}
    >
      {/* Book spine */}
      <div className={`absolute top-0 bottom-0 left-0 w-2.5 ${current.spineClass} pointer-events-none`} />

      {/* Minimal corner ornament */}
      <div
        className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-current opacity-35 rounded-tr-sm pointer-events-none"
        aria-hidden="true"
      />

      {/* Top badge */}
      <div className="relative z-10 mt-2 pl-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-chip text-[11px] font-medium uppercase tracking-wider ${current.badgeClass}`}
        >
          <ThemeIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
          {t(`storyThemes.${theme}`, theme)}
        </span>
      </div>

      {/* Center title */}
      <div className="relative z-10 my-auto px-2 pl-3">
        <div className="w-8 h-px bg-current opacity-30 mx-auto mb-3" />
        <h3
          className={`font-serif font-semibold leading-snug tracking-tight line-clamp-3 ${size === 'sm' ? 'text-sm' : size === 'md' ? 'text-base' : size === 'lg' ? 'text-lg' : 'text-xl'
            }`}
        >
          {title}
        </h3>
        <div className="w-8 h-px bg-current opacity-30 mx-auto mt-3" />
        {protagonist && (
          <p className="mt-2.5 text-xs font-sans opacity-80">
            {t('stories.featuring', 'Featuring')} <span className="font-medium">{protagonist}</span>
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="relative z-10 w-full pl-2 flex flex-col items-center gap-0.5 text-[11px] opacity-75">
        {timeframe && (
          <span>
            {formatDate(timeframe.start)} – {formatDate(timeframe.end)}
          </span>
        )}
        <span className="font-serif italic text-[10px]">
          {t('stories.mindDiaryEdition', 'MindDiary Edition')}
        </span>
      </div>
    </div>
  );
};
