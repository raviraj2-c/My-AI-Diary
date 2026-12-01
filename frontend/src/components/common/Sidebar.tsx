import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, BookOpen, Smile, Wind, MessageCircle, PenLine } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();

  const navigation = [
    { nameKey: 'nav.home', defaultName: 'Home', href: '/', icon: Home },
    { nameKey: 'nav.journal', defaultName: 'Journal', href: '/journal', icon: BookOpen },
    { nameKey: 'nav.mood', defaultName: 'Mood', href: '/mood', icon: Smile },
    { nameKey: 'nav.calm', defaultName: 'Calm', href: '/calm', icon: Wind },
    { nameKey: 'nav.talk', defaultName: 'Talk', href: '/talk', icon: MessageCircle },
  ];

  return (
    <aside
      aria-label="Desktop sidebar navigation"
      className="hidden md:flex flex-col md:w-20 lg:w-56 fixed top-16 left-0 bottom-0 bg-surface/90 backdrop-blur-md border-r border-border py-5 px-2.5 lg:px-3.5 gap-4 transition-all duration-200 z-30"
    >
      <Link
        to="/write"
        aria-label={t('nav.write', 'Write')}
        title={t('nav.write', 'Write')}
        className="w-full min-h-[44px] px-2 lg:px-4 py-2.5 rounded-card bg-gradient-to-r from-primary-400 to-primary-500 text-on-accent border border-primary-500/40 shadow-soft font-semibold text-sm flex items-center justify-center gap-2 hover:from-primary-500 hover:to-primary-600 hover:text-white transition-all active:scale-[0.98] shrink-0"
      >
        <PenLine size={18} strokeWidth={1.75} className="shrink-0" />
        <span className="md:hidden lg:inline">{t('nav.write', 'Write')}</span>
      </Link>

      <nav aria-label="Primary navigation" className="flex-1 flex flex-col gap-1.5 w-full">
        {navigation.map((item) => {
          const isActive =
            item.href === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.href);
          const Icon = item.icon;
          const label = t(item.nameKey, item.defaultName);
          return (
            <Link
              key={item.href}
              to={item.href}
              aria-label={label}
              title={label}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[44px] flex items-center justify-center lg:justify-start gap-3 px-2.5 lg:px-3 py-2 rounded-card text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-accent-tint text-text font-semibold shadow-soft border border-primary-400/30'
                  : 'border border-transparent text-muted hover:text-text hover:bg-surface-subtle'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isActive ? 'bg-primary-400/25 text-primary-700 dark:text-primary-300' : 'text-current'
                }`}
              >
                <Icon size={18} strokeWidth={1.75} />
              </span>
              <span className="md:hidden lg:inline truncate">{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};
