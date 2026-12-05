import React from 'react';
import { useTranslation } from 'react-i18next';

export const AuthSanctuaryIllustration: React.FC<{ className?: string }> = ({ className = 'w-full' }) => {
  const { t } = useTranslation();
  return (
    <div className={`overflow-hidden rounded-2xl border border-border shadow-soft ${className}`}>
      <img decoding="async"
        src="/images/auth-sanctuary.webp"
        alt={t('auth.heroTitle', 'A quiet, private room for your mind.')}
        className="w-full h-52 sm:h-64 object-cover"
      />
    </div>
  );
};

export const OnboardingStepIllustration: React.FC<{ step: 1 | 2 | 3; className?: string }> = ({
  step,
  className = 'w-full',
}) => {
  const { t } = useTranslation();
  const map = {
    1: { src: '/images/onboarding-privacy.webp', alt: t('onboarding.step1Title', 'Private by design') },
    2: { src: '/images/home-day.webp', alt: t('onboarding.step2Title', 'Optional AI support') },
    3: { src: '/images/home-sunrise.webp', alt: t('onboarding.step3Title', 'Ready to begin') },
  }[step];

  return (
    <div className={`overflow-hidden rounded-2xl border border-border shadow-soft ${className}`}>
      <img decoding="async" src={map.src} alt={map.alt} className="w-full h-36 object-cover" />
    </div>
  );
};

export const EmptyJournalIllustration: React.FC<{ className?: string }> = ({ className = 'w-56 mx-auto' }) => {
  const { t } = useTranslation();
  return (
    <div className={`overflow-hidden rounded-2xl border border-border shadow-soft ${className}`}>
      <img decoding="async"
        src="/images/empty-journal.webp"
        alt={t('journal.noEntries', 'No entries yet')}
        className="w-full h-32 object-cover"
      />
    </div>
  );
};

export const ErrorIllustration: React.FC<{ className?: string }> = ({ className = 'w-56 mx-auto' }) => {
  const { t } = useTranslation();
  return (
    <div className={`overflow-hidden rounded-2xl border border-border shadow-soft ${className}`}>
      <img decoding="async"
        src="/images/error-calm.webp"
        alt={t('common.error', 'Something went wrong')}
        className="w-full h-32 object-cover"
      />
    </div>
  );
};

export const HomeGreetingArt: React.FC<{ period: 'morning' | 'afternoon' | 'evening'; className?: string }> = ({
  period,
  className = 'w-28 h-28 shrink-0',
}) => {
  const { t } = useTranslation();
  const src =
    period === 'morning'
      ? '/images/home-sunrise.webp'
      : period === 'afternoon'
      ? '/images/home-day.webp'
      : '/images/calm-lake.webp';

  return (
    <div className={`overflow-hidden rounded-2xl border border-border shadow-soft ${className}`}>
      <img decoding="async"
        src={src}
        alt={t('nav.home', 'Home')}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const MoodFaceSvg: React.FC<{ score: number; className?: string }> = ({ score, className = 'w-7 h-7' }) => {
  const palette =
    score <= 2
      ? { bg: '#FEE2E2', stroke: '#DC2626', mouth: 'M15 27C17.5 23.5 22.5 23.5 25 27' }
      : score <= 4
      ? { bg: '#F3F0FF', stroke: '#7C3AED', mouth: 'M14 26C17 24.5 23 24.5 26 26' }
      : score <= 6
      ? { bg: '#E0F2FE', stroke: '#0284C7', mouth: 'M14 25H26' }
      : score <= 8
      ? { bg: '#ECFDF5', stroke: '#059669', mouth: 'M14 23C16.5 27 23.5 27 26 23' }
      : { bg: '#FFF7ED', stroke: '#D97706', mouth: 'M13 22C16 28 24 28 27 22' };

  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill={palette.bg} stroke={palette.stroke} strokeWidth="2" />
      <circle cx="14.5" cy="16" r="1.8" fill={palette.stroke} />
      <circle cx="25.5" cy="16" r="1.8" fill={palette.stroke} />
      <path d={palette.mouth} stroke={palette.stroke} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};
