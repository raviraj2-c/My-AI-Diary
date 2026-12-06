import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useHomeSummary, useInvalidateWellness } from '../hooks/useQueries';
import { useSettings } from '../hooks/useSettings';
import { WellnessService } from '../services/wellnessService';
import { Card, Button, Chip, EmptyState, Skeleton } from '../components/ui';
import { Flame, GraduationCap, Smile, BookOpen, PenLine, Wind, MessageCircle } from 'lucide-react';
import { HomeHeroPhoto, MoodFaceSvg, EmptyJournalIllustration } from '../components/common/Illustrations';
import { getMoodMeta } from '../utils/moods';
import { getRandomQuoteByMood } from '../data/quotes';

export interface DashboardProps {
 weeklyMoodSummary?: string;
 recommendedActivity?: string;
}

const QUICK_MOODS = [
  { score: 2, labelKey: 'moods.sad' },
  { score: 4, labelKey: 'moods.anxious' },
  { score: 6, labelKey: 'moods.neutral' },
  { score: 8, labelKey: 'moods.happy' },
  { score: 9, labelKey: 'moods.excited' },
];

export const Dashboard: React.FC<DashboardProps> = () => {
 const { user } = useAuth();
 const { settings } = useSettings();
 const { t, i18n } = useTranslation();
 const navigate = useNavigate();
 const { data: summary, isLoading, isError, refetch } = useHomeSummary();
 const invalidateWellness = useInvalidateWellness();
 const [quickSaved, setQuickSaved] = useState(false);

 const todayScore = summary?.todayScore ?? null;
 const streakDays = summary?.streakDays ?? 0;
 const lastEntry = summary?.lastEntry ?? null;
 const quote = getRandomQuoteByMood(lastEntry?.mood || 'peaceful', i18n.language);

 const getGreeting = () => {
 const hour = new Date().getHours();
 if (hour < 12) return t('dashboard.greetingMorning', 'Good morning');
 if (hour < 18) return t('dashboard.greetingAfternoon', 'Good afternoon');
 return t('dashboard.greetingEvening', 'Good evening');
 };

 const handleQuickMood = async (score: number) => {
 try {
 await WellnessService.saveCheckIn({ moodScore: score, emotions: [] });
 setQuickSaved(true);
 await invalidateWellness();
 } catch {
 // handled by toast/retry
 }
 };

 if (isLoading) {
 return (
 <div className="space-y-4">
 <Skeleton className="h-10 w-56" />
 <Skeleton className="h-24 w-full" />
 <Skeleton className="h-28 w-full" />
 </div>
 );
 }

 if (isError && !summary) {
 return (
 <Card className="text-center space-y-3">
 <p className="text-sm text-danger">{t('common.error')}</p>
 <Button variant="secondary" size="sm" onClick={() => refetch()}>
 {t('common.retry')}
 </Button>
 </Card>
 );
 }

 const weekDays = (summary?.weekDays || []).map((wd: { date: string; score: number | null }) => {
 const d = new Date(`${wd.date}T12:00:00Z`);
 return {
 dateKey: wd.date,
 dayName: d.toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-US', { weekday: 'narrow' }),
 score: wd.score,
 };
 });

  const getPeriod = (): 'morning' | 'afternoon' | 'evening' => {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  };

  return (
  <div className="space-y-6">
    {/* Hero Greeting Card: time-of-day landscape photo with a legible gradient */}
    <section className="relative overflow-hidden rounded-3xl border border-border shadow-soft min-h-[220px] sm:min-h-[240px] flex">
      <HomeHeroPhoto period={getPeriod()} className="absolute inset-0 w-full h-full object-cover animate-slow-zoom" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-ink/85 via-ink/60 to-ink/15"
      />
      <div className="relative z-10 flex flex-col justify-end sm:justify-center w-full p-5 sm:p-8 gap-3 text-on-photo">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold glass-panel text-on-photo">
            <Flame className="w-3.5 h-3.5" />
            <span>{streakDays} {t('dashboard.streakDays', 'days')}</span>
          </span>
        </div>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight drop-shadow-md">
          {getGreeting()}, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-sm sm:text-base text-on-photo/85 italic max-w-xl leading-relaxed drop-shadow">
          {`"${quote.text}" — ${quote.author}`}
        </p>
        <div className="pt-1">
          <Button
            type="button"
            variant="primary"
            size="lg"
            icon={PenLine}
            className="w-full sm:w-auto shadow-lg"
            onClick={() => navigate('/write', { state: { from: '/' } })}
          >
            {t('dashboard.writeToday', "Write today's entry")}
          </Button>
        </div>
      </div>
    </section>

    {/* 5 SVG Mood Faces Quick Check-in */}
    <Card padding="sm" className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-text">
          {t('dashboard.howAreYou', 'How are you?')}
        </span>
        {(quickSaved || todayScore != null) && (
          <Link to="/mood" className="text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline">
            {t('dashboard.addMore', 'Add more')}
          </Link>
        )}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {QUICK_MOODS.map((m) => {
          const active = todayScore === m.score;
          const label = t(m.labelKey);
          return (
            <button
              key={m.score}
              type="button"
              onClick={() => handleQuickMood(m.score)}
              aria-label={label}
              aria-pressed={active}
              className={`min-h-[44px] py-2.5 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-150 ${
                active
                  ? 'bg-accent-tint border-primary-500 shadow-soft scale-[1.03]'
                  : 'bg-surface text-text border-border hover:bg-surface-subtle'
              }`}
            >
              <MoodFaceSvg score={m.score} className="w-8 h-8" />
              <span className="text-[11px] font-medium text-text truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </div>
    </Card>

    {/* Quick-Action Grid */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {[
        { to: '/write', icon: PenLine, title: t('nav.write', 'Write'), desc: t('dashboard.actionWriteDesc', 'Reflect in peace'), tone: 'bg-accent-tint text-primary-700 dark:text-primary-300' },
        { to: '/calm', icon: Wind, title: t('nav.calm', 'Calm'), desc: t('dashboard.actionCalmDesc', 'Breathe & ground'), tone: 'bg-sage-tint text-sage' },
        { to: '/talk', icon: MessageCircle, title: t('nav.talk', 'Talk'), desc: t('dashboard.actionTalkDesc', 'Gentle companion'), tone: 'bg-lavender-tint text-lavender' },
        { to: '/mood', icon: Smile, title: t('nav.mood', 'Mood'), desc: t('dashboard.actionMoodDesc', 'Track & patterns'), tone: 'bg-peach-tint text-peach' },
      ].map((act) => {
        const Icon = act.icon;
        return (
          <Link
            key={act.to}
            to={act.to}
            state={act.to === '/write' ? { from: '/' } : undefined}
            className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5 sm:p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-primary-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 ${act.tone}`}>
              <Icon className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-text">{act.title}</p>
              <p className="text-xs text-muted leading-snug">{act.desc}</p>
            </div>
          </Link>
        );
      })}
    </div>

    {/* Card 1: This Week (7 dots) */}
    <Card padding="sm">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-sm font-semibold text-text">
          {t('dashboard.thisWeek', 'This week')}
        </span>
        <div className="flex items-center gap-3">
          {weekDays.map((day: { dateKey: string; dayName: string; score: number | null }) => {
            const dotClass =
              day.score == null
                ? 'border border-border bg-surface-subtle'
                : day.score >= 8
                ? 'bg-sage'
                : day.score >= 6
                ? 'bg-primary-400'
                : day.score >= 4
                ? 'bg-lavender'
                : 'bg-peach';
            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-1" title={`${day.dateKey}: ${day.score ?? '—'}`}>
                <span className="text-xs text-muted">{day.dayName}</span>
                <span className={`w-4 h-4 rounded-full transition-transform ${dotClass}`} />
              </div>
            );
          })}
        </div>
      </div>
    </Card>

    {/* Card 2: Last Entry or EmptyState */}
    {lastEntry ? (
      <Card
        hover
        className="cursor-pointer border-l-4 border-l-primary-400"
        onClick={() => navigate(`/write/${lastEntry.id}`, { state: { entryId: lastEntry.id, from: '/' } })}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-serif text-base font-semibold text-text truncate">{lastEntry.title}</p>
            <p className="text-xs text-muted mt-0.5">
              {new Date(lastEntry.date).toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-US', {
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
          <Chip tone="sky">
            {getMoodMeta(lastEntry.mood).label}
          </Chip>
        </div>
      </Card>
    ) : (
      <EmptyState
        icon={<EmptyJournalIllustration className="w-28 h-20" />}
        message={t('dashboard.noEntries', 'Your diary is quiet right now.')}
        actionLabel={t('dashboard.writeFirst', 'Write entry')}
        onAction={() => navigate('/write', { state: { from: '/' } })}
      />
    )}

    {/* Stories Card: photo banner */}
    <Link
      to="/journal?tab=stories"
      className="group relative block overflow-hidden rounded-3xl border border-border shadow-soft min-h-[120px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
    >
      <img
        src="/images/home-day.webp"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/45 to-transparent" />
      <div className="relative z-10 flex items-center justify-between gap-3 p-5 sm:p-6 text-on-photo min-h-[120px]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="p-2.5 rounded-2xl glass-panel shrink-0">
            <BookOpen size={20} strokeWidth={1.75} />
          </span>
          <span className="font-serif text-base sm:text-lg font-semibold drop-shadow">
            {t('dashboard.storiesCardTitle', 'Turn this month into a story')}
          </span>
        </div>
        <span className="text-xs font-semibold shrink-0 rounded-full px-3 py-1.5 glass-panel group-hover:bg-on-photo/25 transition-colors">
          {t('dashboard.storiesCardCta', 'Create story')}
        </span>
      </div>
    </Link>

      {/* Card 3 (Conditional): Student Card */}
 {settings.isStudent && (
 <Card
 className="cursor-pointer hover:bg-accent-tint transition-colors"
 onClick={() => navigate('/student')}
 >
 <div className="flex items-center justify-between gap-3">
 <div className="flex items-center gap-2.5">
 <GraduationCap size={20} strokeWidth={1.75} className="text-text" />
 <span className="text-sm font-semibold text-text">
 {t('nav.student', 'Student')}
 </span>
 </div>
 <span className="text-xs text-muted">{t('common.open', 'Open')}</span>
 </div>
 </Card>
 )}

 </div>
 );
};

export default Dashboard;
